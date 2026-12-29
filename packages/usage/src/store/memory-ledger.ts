import { asNumber, usageError } from "./credits";
import { turnKey, type TurnKey, type UsageLedger } from "./ledger";

interface BudgetRow {
  used: number;
  limit: number;
}

interface HoldRow {
  id: string;
  reserved: number;
  budgets: BudgetRow[];
  expiresAt: number;
  liable: boolean;
}

/**
 * Test ledger. Each operation runs synchronously through the last map update,
 * so another turn cannot observe a partly applied reservation.
 */
export function createMemoryLedger(): UsageLedger {
  const budgets = new Map<string, BudgetRow>();
  const holds = new Map<string, HoldRow>();
  const settled = new Set<string>();

  function openHold(input: TurnKey) {
    const hold = holds.get(turnKey(input));
    return hold?.id === input.holdId ? hold : undefined;
  }

  function refund(key: string, hold: HoldRow) {
    for (const budget of hold.budgets) budget.used -= hold.reserved;
    holds.delete(key);
  }

  return {
    async admit(input) {
      const key = turnKey(input);
      if (holds.has(key)) {
        throw usageError("TURN_IN_PROGRESS", "This turn is already running.");
      }
      if (input.trigger !== "regenerate-message" && settled.has(key)) {
        throw usageError("TURN_SETTLED", "This turn already settled.");
      }

      const { hold, budgets: limits } = input.quote;
      for (const { id, limit } of limits) {
        if ((budgets.get(id)?.used ?? 0) > limit - hold) {
          throw usageError(
            "QUOTA_EXCEEDED",
            "Not enough credit for this turn.",
          );
        }
      }
      const rows = limits.map(({ id, limit }) => {
        const row = budgets.get(id) ?? { used: 0, limit };
        row.used += hold;
        row.limit = limit;
        budgets.set(id, row);
        return row;
      });
      holds.set(key, {
        id: input.holdId,
        reserved: hold,
        budgets: rows,
        liable: false,
        expiresAt: input.now.getTime() + input.pendingTtlMs,
      });
    },

    async markLiable(input, liableTtlMs) {
      const hold = openHold(input);
      const now = Date.now();
      if (!hold || hold.liable || hold.expiresAt <= now) {
        throw usageError("STORE_UNAVAILABLE", "The hold is not pending.");
      }
      hold.liable = true;
      hold.expiresAt = now + liableTtlMs;
    },

    async settle(input) {
      const hold = openHold(input);
      if (!hold?.liable) return;
      const key = turnKey(input);
      const updates = hold.budgets.map((row) => ({
        row,
        used: asNumber(row.used - hold.reserved + input.credits),
      }));
      for (const { row, used } of updates) row.used = used;
      settled.add(key);
      holds.delete(key);
    },

    async release(input) {
      const hold = openHold(input);
      if (hold) refund(turnKey(input), hold);
    },

    async abandon() {
      // Liable holds stay charged until settlement or expiry.
    },

    async budget(id) {
      const { used, limit } = budgets.get(id) ?? { used: 0, limit: 0 };
      return { id, used, limit, remaining: Math.max(0, limit - used) };
    },

    async releaseExpired(now) {
      let released = 0;
      let kept = 0;
      for (const [key, hold] of holds) {
        if (hold.expiresAt > now.getTime()) continue;
        if (!hold.liable) {
          refund(key, hold);
          released += 1;
        } else {
          settled.add(key);
          holds.delete(key);
          kept += 1;
        }
      }
      return { released, kept };
    },
  };
}
