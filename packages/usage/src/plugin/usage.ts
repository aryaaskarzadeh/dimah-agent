import type { AgentPlugin, AgentSubject } from "@dimah-agent/server";
import {
  assertCredits,
  usageError,
  USAGE_ERROR_STATUS,
} from "../store/credits";
import { createFumaLedger } from "../store/fuma-ledger";
import type { AgentUsageClient } from "../fuma-db";
import type { UsageLedger, UsageQuote } from "../store/ledger";
import { usageEndpoints } from "./endpoints";

const DEFAULT_PENDING_TTL_MS = 15 * 60 * 1000;
const DEFAULT_LIABLE_TTL_MS = 60 * 60 * 1000;

export interface UsageOptions<Subject extends AgentSubject = AgentSubject> {
  client?: AgentUsageClient;
  /** Test ledger. Production passes `client`. */
  ledger?: UsageLedger;
  toCredits: (input: {
    agent: string;
    subject: Subject;
    usage: {
      inputTokens: number | undefined;
      outputTokens: number | undefined;
    };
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
}

export interface UsageApi {
  budget: (input: { id: string }) => Promise<{
    id: string;
    used: number;
    limit: number;
    remaining: number;
  }>;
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
  const ledger =
    options.ledger ??
    (options.client
      ? createFumaLedger(
          options.client,
          options.liableTtlMs ?? DEFAULT_LIABLE_TTL_MS,
        )
      : undefined);
  if (!ledger) {
    throw new Error("usage() needs a FumaDB client or a ledger.");
  }
  const pendingTtlMs = options.pendingTtlMs ?? DEFAULT_PENDING_TTL_MS;
  const liableTtlMs = options.liableTtlMs ?? DEFAULT_LIABLE_TTL_MS;

  const api = {
    budget: ({ id }: { id: string }) => ledger.budget(id),
    releaseExpired: ({ now }: { now?: Date } = {}) =>
      ledger.releaseExpired(now ?? new Date(), liableTtlMs),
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
        const quote = await options.quote({
          agent: ctx.agent,
          subject: ctx.subject,
        });
        assertQuote(quote);
        await ledger.admit({
          subjectId: ctx.subject.id,
          agent: ctx.agent,
          userMessageId: ctx.userMessageId,
          trigger: ctx.trigger,
          quote,
          now: new Date(),
          pendingTtlMs,
        });
      },
      async beforeProvider(ctx) {
        await ledger.markLiable({
          subjectId: ctx.subject.id,
          agent: ctx.agent,
          userMessageId: ctx.userMessageId,
        });
      },
      async settle(ctx) {
        const credits = assertCredits(
          await options.toCredits({
            agent: ctx.agent,
            subject: ctx.subject,
            usage: ctx.usage,
          }),
          "toCredits",
        );
        await ledger.settle({
          subjectId: ctx.subject.id,
          agent: ctx.agent,
          userMessageId: ctx.userMessageId,
          credits,
          inputTokens: ctx.usage.inputTokens ?? 0,
          outputTokens: ctx.usage.outputTokens ?? 0,
        });
      },
      async release(ctx) {
        await ledger.release({
          subjectId: ctx.subject.id,
          agent: ctx.agent,
          userMessageId: ctx.userMessageId,
        });
      },
      async abandon(ctx) {
        await ledger.abandon({
          subjectId: ctx.subject.id,
          agent: ctx.agent,
          userMessageId: ctx.userMessageId,
        });
      },
    },
  };
}

function assertQuote(quote: UsageQuote): void {
  assertCredits(quote.hold, "hold");
  if (quote.hold === 0) {
    throw usageError("QUOTE_INVALID", "hold must be greater than zero.");
  }
  if (quote.budgets.length === 0) {
    throw usageError("QUOTE_INVALID", "A turn needs at least one budget.");
  }
  const seen = new Set<string>();
  for (const budget of quote.budgets) {
    if (!budget.id) {
      throw usageError("QUOTE_INVALID", "A budget id is required.");
    }
    if (seen.has(budget.id)) {
      throw usageError("QUOTE_INVALID", `Duplicate budget id: ${budget.id}`);
    }
    seen.add(budget.id);
    assertCredits(budget.limit, "limit");
  }
}
