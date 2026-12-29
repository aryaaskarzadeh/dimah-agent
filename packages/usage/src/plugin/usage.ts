import type {
  AgentPlugin,
  AgentSubject,
  SettleContext,
  TurnContext,
} from "@dimah-agent/server";
import {
  assertCredits,
  usageError,
  USAGE_ERROR_STATUS,
} from "../store/credits";
import { createFumaLedger } from "../store/fuma-ledger";
import type { AgentUsageClient } from "../fuma-db";
import { assertTurnIds, isUsageId } from "../schema/identifiers";
import type {
  BudgetSnapshot,
  TurnKey,
  UsageLedger,
  UsageQuote,
} from "../store/ledger";
import { usageEndpoints } from "./endpoints";

const DEFAULT_PENDING_TTL_MS = 15 * 60 * 1000;
const DEFAULT_LIABLE_TTL_MS = 60 * 60 * 1000;

type UsageStore =
  | { client: AgentUsageClient; ledger?: never }
  | { client?: never; ledger: UsageLedger };

export type UsageOptions<Subject extends AgentSubject = AgentSubject> =
  UsageStore & {
    toCredits: (input: {
      agent: string;
      subject: Subject;
      usage: SettleContext<Subject>["usage"];
    }) => number | Promise<number>;
    quote: (input: {
      agent: string;
      subject: Subject;
    }) => UsageQuote | Promise<UsageQuote>;
    pendingTtlMs?: number;
    liableTtlMs?: number;
    /**
     * Who may read a budget over HTTP. The in-process `budget()` call does not
     * use this check.
     */
    canReadBudget: (input: {
      subject: Subject;
      id: string;
    }) => boolean | Promise<boolean>;
  };

export interface UsageApi {
  budget: (input: { id: string }) => Promise<BudgetSnapshot>;
  releaseExpired: (input?: { now?: Date }) => Promise<{
    released: number;
    kept: number;
  }>;
}

export type UsagePlugin<Subject extends AgentSubject = AgentSubject> =
  AgentPlugin<Subject> & {
    id: "usage";
    api: UsageApi;
  };

export function usage<Subject extends AgentSubject = AgentSubject>(
  options: UsageOptions<Subject>,
): UsagePlugin<Subject> {
  const pendingTtlMs = options.pendingTtlMs ?? DEFAULT_PENDING_TTL_MS;
  const liableTtlMs = options.liableTtlMs ?? DEFAULT_LIABLE_TTL_MS;
  for (const [name, ttl] of Object.entries({ pendingTtlMs, liableTtlMs })) {
    if (
      !Number.isSafeInteger(ttl) ||
      ttl <= 0 ||
      !Number.isFinite(new Date(Date.now() + ttl).getTime())
    ) {
      throw new RangeError(
        `${name} must be a positive duration in milliseconds.`,
      );
    }
  }
  if (Boolean(options.client) === Boolean(options.ledger)) {
    throw new Error("usage() needs exactly one of client or ledger.");
  }
  const ledger = options.ledger ?? createFumaLedger(options.client);

  const api: UsageApi = {
    async budget({ id }) {
      if (!isUsageId(id)) throw new RangeError("Invalid budget id.");
      return ledger.budget(id);
    },
    async releaseExpired({ now = new Date() } = {}) {
      if (!Number.isFinite(now.getTime())) {
        throw new RangeError("Invalid cleanup date.");
      }
      return ledger.releaseExpired(new Date(now));
    },
  };

  return {
    id: "usage",
    errorCodes: USAGE_ERROR_STATUS,
    api,
    endpoints: usageEndpoints(api, (input) =>
      options.canReadBudget({
        subject: input.subject as Subject,
        id: input.id,
      }),
    ),
    hooks: {
      async admit(ctx) {
        assertTurnIds(ctx);
        const quote = validateQuote(
          await options.quote({
            agent: ctx.agent,
            subject: ctx.subject,
          }),
        );
        await ledger.admit({
          ...reservation(ctx),
          trigger: ctx.trigger,
          quote,
          now: new Date(),
          pendingTtlMs,
        });
      },
      async beforeProvider(ctx) {
        await ledger.markLiable(reservation(ctx), liableTtlMs);
      },
      async settle(ctx) {
        const { inputTokens, outputTokens } = ctx.usage;
        if (inputTokens !== undefined) {
          assertCredits(inputTokens, "inputTokens");
        }
        if (outputTokens !== undefined) {
          assertCredits(outputTokens, "outputTokens");
        }
        const credits = assertCredits(
          await options.toCredits({
            agent: ctx.agent,
            subject: ctx.subject,
            usage: ctx.usage,
          }),
          "toCredits",
        );
        await ledger.settle({
          ...reservation(ctx),
          credits,
          inputTokens,
          outputTokens,
        });
      },
      async release(ctx) {
        await ledger.release(reservation(ctx));
      },
      async abandon(ctx) {
        await ledger.abandon(reservation(ctx));
      },
    },
  };
}

function reservation(ctx: TurnContext): TurnKey {
  return {
    holdId: ctx.attemptId,
    subjectId: ctx.subject.id,
    agent: ctx.agent,
    userMessageId: ctx.userMessageId,
  };
}

/** Snapshot validated values before the ledger awaits any store operation. */
function validateQuote(quote: UsageQuote): UsageQuote {
  const hold = assertCredits(quote?.hold, "hold");
  if (hold === 0) {
    throw usageError("QUOTE_INVALID", "hold must be greater than zero.");
  }
  if (!Array.isArray(quote.budgets) || quote.budgets.length === 0) {
    throw usageError("QUOTE_INVALID", "A turn needs at least one budget.");
  }
  const seen = new Set<string>();
  const budgets = [];
  for (const budget of quote.budgets) {
    const id = budget?.id;
    if (!isUsageId(id)) {
      throw usageError("QUOTE_INVALID", "A valid budget id is required.");
    }
    if (seen.has(id)) {
      throw usageError("QUOTE_INVALID", "Budget ids must be unique.");
    }
    seen.add(id);
    budgets.push({ id, limit: assertCredits(budget.limit, "limit") });
  }
  return { hold, budgets };
}
