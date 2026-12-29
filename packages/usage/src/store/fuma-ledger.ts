import { UniqueConstraintError } from "fumadb";
import { increment } from "fumadb/query";
import { AgentError } from "@dimah-agent/server";
import { asNumber, usageError } from "./credits";
import { USAGE_SCHEMA_VERSION, type AgentUsageClient } from "../fuma-db";
import type { AdmitInput, TurnKey, UsageLedger } from "./ledger";

type Orm = ReturnType<AgentUsageClient["orm"]>;

export function createFumaLedger(
  client: AgentUsageClient,
  liableTtlMs = 60 * 60 * 1000,
): UsageLedger {
  async function withStore<T>(run: (db: Orm) => Promise<T>): Promise<T> {
    try {
      const version = await client.version();
      if (version !== USAGE_SCHEMA_VERSION) {
        throw usageError(
          "STORE_UNAVAILABLE",
          `Usage schema is ${version}, expected ${USAGE_SCHEMA_VERSION}.`,
        );
      }
      return await run(client.orm(version));
    } catch (error) {
      if (error instanceof AgentError) throw error;
      throw usageError("STORE_UNAVAILABLE", "The usage store failed.");
    }
  }

  return {
    admit(input) {
      return withStore(async (db) => {
        const budgets = [...input.quote.budgets].sort((a, b) =>
          compareIds(a.id, b.id),
        );
        const holdId = input.holdId ?? crypto.randomUUID();
        // Another transaction may create a previously unseen budget. PostgreSQL
        // aborts a transaction on a unique violation, so retry from the start.
        for (let attempt = 0; ; attempt++) {
          try {
            await db.transaction(async (tx) => {
              await lockTurn(tx, input, holdId);
              for (const budget of budgets) {
                await reserveBudget(
                  tx,
                  budget.id,
                  budget.limit,
                  input.quote.hold,
                );
              }
              const reserved = BigInt(input.quote.hold);
              await tx.create("usageHold", {
                id: holdId,
                subjectId: input.subjectId,
                agent: input.agent,
                userMessageId: input.userMessageId,
                trigger: input.trigger,
                status: "pending",
                reserved,
                expiresAt: new Date(input.now.getTime() + input.pendingTtlMs),
              });
              for (const budget of budgets) {
                await tx.create("usageHoldBudget", {
                  holdId,
                  budgetId: budget.id,
                  reserved,
                });
              }
            });
            return;
          } catch (error) {
            if (
              !(error instanceof UniqueConstraintError) ||
              attempt >= budgets.length
            ) {
              throw error;
            }
          }
        }
      });
    },

    markLiable(input) {
      return withStore((db) =>
        db.transaction(async (tx) => {
          const holdId = await openHoldId(tx, input);
          if (holdId) {
            const now = new Date();
            const { count } = await tx.updateMany("usageHold", {
              where: (b) =>
                b.and(
                  b("id", "=", holdId),
                  b("status", "=", "pending"),
                  b("expiresAt", ">", now),
                ),
              set: {
                status: "liable",
                expiresAt: new Date(now.getTime() + liableTtlMs),
              },
            });
            if (count === 1) return;
          }
          throw usageError("STORE_UNAVAILABLE", "The hold is not pending.");
        }),
      );
    },

    settle(input) {
      return withStore((db) =>
        db.transaction(async (tx) => {
          const holdId = await openHoldId(tx, input);
          if (!holdId) return;
          const { count } = await tx.updateMany("usageHold", {
            where: (b) =>
              b.and(
                b("id", "=", holdId),
                b.or(b("status", "=", "liable"), b("status", "=", "pending")),
              ),
            set: {
              status: "settled",
              settled: BigInt(input.credits),
              inputTokens: BigInt(input.inputTokens),
              outputTokens: BigInt(input.outputTokens),
            },
          });
          if (count === 1) await finishHold(tx, holdId, input.credits);
        }),
      );
    },

    release(input) {
      return withStore((db) =>
        db.transaction(async (tx) => {
          const holdId = await openHoldId(tx, input);
          if (!holdId) return;
          // A later beforeProvider hook can still stop this exact attempt.
          await refund(tx, holdId, input.holdId !== undefined);
        }),
      );
    },

    async abandon() {
      // Liable holds stay charged until settlement or expiry.
    },

    budget(id) {
      return withStore(async (db) => {
        const row = await db.findFirst("usageBudget", {
          where: (b) => b("id", "=", id),
        });
        const used = row ? asNumber(row.used) : 0;
        const limit = row ? asNumber(row.limitCredits) : 0;
        return { id, used, limit, remaining: Math.max(0, limit - used) };
      });
    },

    releaseExpired(now) {
      return withStore(async (db) => {
        let released = 0;
        let kept = 0;
        const expired = await db.findMany("usageHold", {
          where: (b) =>
            b.and(
              b.or(b("status", "=", "pending"), b("status", "=", "liable")),
              b("expiresAt", "<=", now),
            ),
        });
        for (const hold of expired) {
          if (hold.status === "pending") {
            released += await db.transaction((tx) =>
              refund(tx, hold.id, false),
            );
          } else {
            kept += await db.transaction(async (tx) => {
              const { count } = await tx.updateMany("usageHold", {
                where: (b) =>
                  b.and(b("id", "=", hold.id), b("status", "=", "liable")),
                set: { status: "settled", settled: hold.reserved },
              });
              if (count === 1) await unlock(tx, hold.id);
              return count;
            });
          }
        }
        return { released, kept };
      });
    },
  };
}

/** Acquire the unique key before checking history or touching any budgets. */
async function lockTurn(
  tx: Orm,
  input: AdmitInput,
  holdId: string,
): Promise<void> {
  try {
    await tx.create("usageTurnLock", {
      subjectId: input.subjectId,
      agent: input.agent,
      userMessageId: input.userMessageId,
      holdId,
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw usageError("TURN_IN_PROGRESS", "This turn is already running.");
    }
    throw error;
  }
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
  if (settled) throw usageError("TURN_SETTLED", "This turn already settled.");
}

async function reserveBudget(
  tx: Orm,
  id: string,
  limit: number,
  hold: number,
): Promise<void> {
  if (hold > limit) {
    throw usageError("QUOTA_EXCEEDED", "Not enough credit for this turn.");
  }
  // An insert race restarts admission. A failed conditional update on an
  // existing row means this budget really cannot cover the hold.
  const existing = await tx.findFirst("usageBudget", {
    where: (b) => b("id", "=", id),
  });
  if (!existing) {
    await tx.create("usageBudget", {
      id,
      used: BigInt(hold),
      limitCredits: BigInt(limit),
    });
    return;
  }
  const { count } = await tx.updateMany("usageBudget", {
    where: (b) =>
      b.and(b("id", "=", id), b("used", "<=", BigInt(limit - hold))),
    set: { used: increment(BigInt(hold)), limitCredits: BigInt(limit) },
  });
  if (count !== 1) {
    throw usageError("QUOTA_EXCEEDED", "Not enough credit for this turn.");
  }
}

async function openHoldId(tx: Orm, input: TurnKey) {
  const lock = await tx.findFirst("usageTurnLock", {
    where: (b) =>
      b.and(
        b("subjectId", "=", input.subjectId),
        b("agent", "=", input.agent),
        b("userMessageId", "=", input.userMessageId),
      ),
  });
  if (input.holdId !== undefined && lock?.holdId !== input.holdId) return;
  return lock?.holdId;
}

async function refund(tx: Orm, holdId: string, beforeProvider: boolean) {
  const { count } = await tx.updateMany("usageHold", {
    where: (b) =>
      b.and(
        b("id", "=", holdId),
        beforeProvider
          ? b.or(b("status", "=", "pending"), b("status", "=", "liable"))
          : b("status", "=", "pending"),
      ),
    set: { status: "released" },
  });
  if (count === 1) await finishHold(tx, holdId, 0);
  return count;
}

// Always take budget locks in the same order, independent of process locale.
function compareIds(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Only the transaction that changed the hold status adjusts the budgets. */
async function finishHold(tx: Orm, holdId: string, credits: number) {
  const shares = await tx.findMany("usageHoldBudget", {
    where: (b) => b("holdId", "=", holdId),
  });
  if (shares.length === 0) throw usageError("STORE_UNAVAILABLE");
  for (const share of shares.sort((a, b) =>
    compareIds(a.budgetId, b.budgetId),
  )) {
    const { count } = await tx.updateMany("usageBudget", {
      where: (b) => b("id", "=", share.budgetId),
      set: { used: increment(BigInt(credits) - BigInt(share.reserved)) },
    });
    if (count !== 1) throw usageError("STORE_UNAVAILABLE");
  }
  await unlock(tx, holdId);
}

async function unlock(tx: Orm, holdId: string) {
  const { count } = await tx.deleteMany("usageTurnLock", {
    where: (b) => b("holdId", "=", holdId),
  });
  if (count !== 1) throw usageError("STORE_UNAVAILABLE");
}
