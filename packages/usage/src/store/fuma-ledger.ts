import { UniqueConstraintError } from "fumadb";
import { increment } from "fumadb/query";
import { AgentError } from "@dimah-agent/server";
import { asNumber, usageError } from "./credits";
import { USAGE_SCHEMA_VERSION, type AgentUsageClient } from "../fuma-db";
import type {
  AdmitInput,
  BudgetSnapshot,
  TurnKey,
  UsageLedger,
} from "./ledger";

type Orm = ReturnType<AgentUsageClient["orm"]>;

export function createFumaLedger(
  client: AgentUsageClient,
  liableTtlMs = 60 * 60 * 1000,
): UsageLedger {
  const orm = async (): Promise<Orm> => {
    let version: string;
    try {
      version = await client.version();
    } catch (error) {
      throw storeError(error);
    }
    if (version !== USAGE_SCHEMA_VERSION) {
      throw usageError(
        "STORE_UNAVAILABLE",
        `Usage schema is ${version}, expected ${USAGE_SCHEMA_VERSION}.`,
      );
    }
    return client.orm(version);
  };

  return {
    async admit(input) {
      const db = await orm();
      try {
        await db.transaction(async (tx) => {
          await assertTurnFree(tx, input);
          const budgets = [...input.quote.budgets].sort((a, b) =>
            a.id.localeCompare(b.id),
          );
          for (const budget of budgets) {
            await reserveBudget(tx, budget.id, budget.limit, input.quote.hold);
          }
          const hold = await tx.create("usageHold", {
            subjectId: input.subjectId,
            agent: input.agent,
            userMessageId: input.userMessageId,
            trigger: input.trigger,
            status: "pending",
            reserved: BigInt(input.quote.hold),
            expiresAt: new Date(input.now.getTime() + input.pendingTtlMs),
          });
          const holdId = String(hold.id);
          for (const budget of budgets) {
            await tx.create("usageHoldBudget", {
              holdId,
              budgetId: budget.id,
              reserved: BigInt(input.quote.hold),
            });
          }
          await tx.create("usageTurnLock", {
            subjectId: input.subjectId,
            agent: input.agent,
            userMessageId: input.userMessageId,
            holdId,
          });
        });
      } catch (error) {
        if (error instanceof UniqueConstraintError) {
          throw await replayError(await orm(), input);
        }
        throw storeError(error);
      }
    },

    async markLiable(input) {
      const db = await orm();
      try {
        const hold = await openHold(db, input);
        if (!hold || hold.status !== "pending") {
          throw usageError("STORE_UNAVAILABLE", "The hold is not pending.");
        }
        await db.updateMany("usageHold", {
          where: (b) =>
            b.and(b("id", "=", String(hold.id)), b("status", "=", "pending")),
          set: {
            status: "liable",
            expiresAt: new Date(Date.now() + liableTtlMs),
          },
        });
      } catch (error) {
        throw storeError(error);
      }
    },

    async settle(input) {
      const db = await orm();
      try {
        await db.transaction(async (tx) => {
          const hold = await openHold(tx, input);
          if (
            !hold ||
            (hold.status !== "liable" && hold.status !== "pending")
          ) {
            return;
          }
          const shares = await tx.findMany("usageHoldBudget", {
            where: (b) => b("holdId", "=", String(hold.id)),
          });
          const reserved = asNumber(hold.reserved);
          const delta = input.credits - reserved;
          for (const share of shares) {
            await tx.updateMany("usageBudget", {
              where: (b) => b("id", "=", String(share.budgetId)),
              set: { used: increment(BigInt(delta)) },
            });
          }
          await tx.updateMany("usageHold", {
            where: (b) => b("id", "=", String(hold.id)),
            set: {
              status: "settled",
              settled: BigInt(input.credits),
              inputTokens: BigInt(input.inputTokens),
              outputTokens: BigInt(input.outputTokens),
            },
          });
          await tx.deleteMany("usageTurnLock", {
            where: (b) =>
              b.and(
                b("subjectId", "=", input.subjectId),
                b("agent", "=", input.agent),
                b("userMessageId", "=", input.userMessageId),
              ),
          });
        });
      } catch (error) {
        throw storeError(error);
      }
    },

    async release(input) {
      const db = await orm();
      try {
        await db.transaction(async (tx) => {
          const hold = await openHold(tx, input);
          if (!hold || hold.status !== "pending") return;
          await refund(tx, hold);
        });
      } catch (error) {
        throw storeError(error);
      }
    },

    async abandon() {
      // Liable holds stay charged until settle or releaseExpired.
    },

    async budget(id) {
      const db = await orm();
      try {
        const row = await db.findFirst("usageBudget", {
          where: (b) => b("id", "=", id),
        });
        return snapshot(id, row);
      } catch (error) {
        throw storeError(error);
      }
    },

    async releaseExpired(now, _liableTtlMs) {
      const db = await orm();
      let released = 0;
      let kept = 0;
      try {
        const pending = await db.findMany("usageHold", {
          where: (b) =>
            b.and(b("status", "=", "pending"), b("expiresAt", "<=", now)),
        });
        for (const hold of pending) {
          await db.transaction(async (tx) => {
            const current = await tx.findFirst("usageHold", {
              where: (b) => b("id", "=", String(hold.id)),
            });
            if (!current || current.status !== "pending") return;
            await refund(tx, current);
            released += 1;
          });
        }
        const liable = await db.findMany("usageHold", {
          where: (b) =>
            b.and(b("status", "=", "liable"), b("expiresAt", "<=", now)),
        });
        for (const hold of liable) {
          await db.transaction(async (tx) => {
            const current = await tx.findFirst("usageHold", {
              where: (b) => b("id", "=", String(hold.id)),
            });
            if (!current || current.status !== "liable") return;
            await tx.updateMany("usageHold", {
              where: (b) => b("id", "=", String(current.id)),
              set: {
                status: "settled",
                settled: current.reserved as bigint,
              },
            });
            await tx.deleteMany("usageTurnLock", {
              where: (b) => b("holdId", "=", String(current.id)),
            });
            kept += 1;
          });
        }
      } catch (error) {
        throw storeError(error);
      }
      return { released, kept };
    },
  };
}

async function assertTurnFree(tx: Orm, input: AdmitInput): Promise<void> {
  const lock = await tx.findFirst("usageTurnLock", {
    where: (b) =>
      b.and(
        b("subjectId", "=", input.subjectId),
        b("agent", "=", input.agent),
        b("userMessageId", "=", input.userMessageId),
      ),
  });
  if (lock) throw await replayError(tx, input);
  if (input.trigger === "regenerate-message") return;
  const settled = await tx.findFirst("usageHold", {
    where: (b) =>
      b.and(
        b("subjectId", "=", input.subjectId),
        b("agent", "=", input.agent),
        b("userMessageId", "=", input.userMessageId),
        b("status", "=", "settled"),
      ),
  });
  if (settled) {
    throw usageError("TURN_SETTLED", "This turn already settled.");
  }
}

async function replayError(tx: Orm, input: TurnKey & { trigger?: string }) {
  const lock = await tx.findFirst("usageTurnLock", {
    where: (b) =>
      b.and(
        b("subjectId", "=", input.subjectId),
        b("agent", "=", input.agent),
        b("userMessageId", "=", input.userMessageId),
      ),
  });
  if (lock) {
    return usageError("TURN_IN_PROGRESS", "This turn is already running.");
  }
  return usageError("TURN_SETTLED", "This turn already settled.");
}

async function reserveBudget(
  tx: Orm,
  id: string,
  limit: number,
  hold: number,
): Promise<void> {
  const existing = await tx.findFirst("usageBudget", {
    where: (b) => b("id", "=", id),
  });
  if (!existing) {
    try {
      await tx.create("usageBudget", {
        id,
        used: 0n,
        limitCredits: BigInt(limit),
      });
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) throw error;
    }
  }
  if (hold > limit) {
    throw usageError("QUOTA_EXCEEDED", "Not enough credit for this turn.");
  }
  const { count } = await tx.updateMany("usageBudget", {
    where: (b) =>
      b.and(b("id", "=", id), b("used", "<=", BigInt(limit - hold))),
    set: {
      used: increment(BigInt(hold)),
      limitCredits: BigInt(limit),
    },
  });
  if (count === 0) {
    throw usageError("QUOTA_EXCEEDED", "Not enough credit for this turn.");
  }
}

async function openHold(tx: Orm, input: TurnKey) {
  const lock = await tx.findFirst("usageTurnLock", {
    where: (b) =>
      b.and(
        b("subjectId", "=", input.subjectId),
        b("agent", "=", input.agent),
        b("userMessageId", "=", input.userMessageId),
      ),
  });
  if (!lock) return null;
  return tx.findFirst("usageHold", {
    where: (b) => b("id", "=", String(lock.holdId)),
  });
}

async function refund(
  tx: Orm,
  hold: {
    id: unknown;
    reserved: unknown;
    subjectId: unknown;
    agent: unknown;
    userMessageId: unknown;
  },
): Promise<void> {
  const shares = await tx.findMany("usageHoldBudget", {
    where: (b) => b("holdId", "=", String(hold.id)),
  });
  for (const share of shares) {
    await tx.updateMany("usageBudget", {
      where: (b) => b("id", "=", String(share.budgetId)),
      set: { used: increment(-BigInt(asNumber(share.reserved))) },
    });
  }
  await tx.updateMany("usageHold", {
    where: (b) => b("id", "=", String(hold.id)),
    set: { status: "released" },
  });
  await tx.deleteMany("usageTurnLock", {
    where: (b) => b("holdId", "=", String(hold.id)),
  });
}

function snapshot(
  id: string,
  row: { used?: unknown; limitCredits?: unknown } | null,
): BudgetSnapshot {
  const used = asNumber(row?.used);
  const limit = asNumber(row?.limitCredits);
  return { id, used, limit, remaining: Math.max(0, limit - used) };
}

function storeError(error: unknown): AgentError {
  if (error instanceof AgentError) return error;
  return usageError("STORE_UNAVAILABLE", "The usage store failed.");
}
