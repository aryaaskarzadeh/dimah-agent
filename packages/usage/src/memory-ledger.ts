import { usageError } from "./credits";
import {
  turnKey,
  type BudgetSnapshot,
  type TurnKey,
  type UsageLedger,
} from "./ledger";

interface BudgetRow {
  used: number;
  limit: number;
}

interface HoldRow {
  key: string;
  status: "pending" | "liable" | "settled" | "released";
  reserved: number;
  budgets: { id: string; reserved: number }[];
  expiresAt: number;
  liableAt?: number;
}

/**
 * In-process ledger for tests and for an app that has not attached Postgres yet.
 * Concurrent admits are serialized, so two turns cannot spend the same remainder.
 */
export function createMemoryLedger(): UsageLedger {
  const budgets = new Map<string, BudgetRow>();
  const holds = new Map<string, HoldRow>();
  const settled = new Set<string>();
  let chain = Promise.resolve();

  const locked = <T>(run: () => Promise<T> | T): Promise<T> => {
    const next = chain.then(run, run);
    chain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };

  return {
    admit(input) {
      return locked(() => {
        const key = turnKey(input);
        const open = holds.get(key);
        if (open && (open.status === "pending" || open.status === "liable")) {
          throw usageError("TURN_IN_PROGRESS", "This turn is already running.");
        }
        if (
          (input.trigger === "submit-message" ||
            input.trigger === "generate") &&
          settled.has(key)
        ) {
          throw usageError("TURN_SETTLED", "This turn already settled.");
        }
        const ordered = [...input.quote.budgets].sort((a, b) =>
          a.id.localeCompare(b.id),
        );
        for (const budget of ordered) {
          const row = budgets.get(budget.id) ?? {
            used: 0,
            limit: budget.limit,
          };
          if (row.used + input.quote.hold > budget.limit) {
            throw usageError(
              "QUOTA_EXCEEDED",
              "Not enough credit for this turn.",
            );
          }
        }
        const shares = [];
        for (const budget of ordered) {
          const row = budgets.get(budget.id) ?? {
            used: 0,
            limit: budget.limit,
          };
          row.used += input.quote.hold;
          row.limit = budget.limit;
          budgets.set(budget.id, row);
          shares.push({ id: budget.id, reserved: input.quote.hold });
        }
        holds.set(key, {
          key,
          status: "pending",
          reserved: input.quote.hold,
          budgets: shares,
          expiresAt: input.now.getTime() + input.pendingTtlMs,
        });
      });
    },

    markLiable(input) {
      return locked(() => {
        const hold = requireOpen(holds, input);
        hold.status = "liable";
        hold.liableAt = Date.now();
      });
    },

    settle(input) {
      return locked(() => {
        const key = turnKey(input);
        const hold = holds.get(key);
        if (!hold || hold.status === "settled" || hold.status === "released")
          return;
        if (hold.status !== "liable" && hold.status !== "pending") return;
        for (const share of hold.budgets) {
          const row = budgets.get(share.id);
          if (!row) continue;
          row.used = row.used - share.reserved + input.credits;
        }
        hold.status = "settled";
        settled.add(key);
        holds.delete(key);
      });
    },

    release(input) {
      return locked(() => {
        const key = turnKey(input);
        const hold = holds.get(key);
        if (!hold || hold.status !== "pending") return;
        for (const share of hold.budgets) {
          const row = budgets.get(share.id);
          if (row) row.used -= share.reserved;
        }
        hold.status = "released";
        holds.delete(key);
      });
    },

    abandon(input) {
      return locked(() => {
        const hold = holds.get(turnKey(input));
        if (hold?.status === "liable") return;
      });
    },

    budget(id) {
      return locked(() => snapshot(id, budgets.get(id)));
    },

    releaseExpired(now, liableTtlMs) {
      return locked(() => {
        let released = 0;
        let kept = 0;
        for (const hold of holds.values()) {
          if (hold.status === "pending" && hold.expiresAt <= now.getTime()) {
            for (const share of hold.budgets) {
              const row = budgets.get(share.id);
              if (row) row.used -= share.reserved;
            }
            holds.delete(hold.key);
            released += 1;
          } else if (
            hold.status === "liable" &&
            (hold.liableAt ?? 0) + liableTtlMs <= now.getTime()
          ) {
            hold.status = "settled";
            settled.add(hold.key);
            holds.delete(hold.key);
            kept += 1;
          }
        }
        return { released, kept };
      });
    },
  };
}

function requireOpen(holds: Map<string, HoldRow>, input: TurnKey): HoldRow {
  const hold = holds.get(turnKey(input));
  if (!hold || hold.status !== "pending") {
    throw usageError("STORE_UNAVAILABLE", "The hold is not pending.");
  }
  return hold;
}

function snapshot(id: string, row: BudgetRow | undefined): BudgetSnapshot {
  const used = row?.used ?? 0;
  const limit = row?.limit ?? 0;
  return { id, used, limit, remaining: Math.max(0, limit - used) };
}
