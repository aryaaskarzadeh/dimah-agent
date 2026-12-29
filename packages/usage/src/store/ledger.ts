import type { HistoryApi } from "./history";
import type { TurnTrigger } from "@dimah-agent/server";

export interface BudgetQuote {
  id: string;
  limit: number;
}

export type UsageMetadata = Readonly<Record<string, string>>;

export interface UsageQuote {
  pricingVersion?: string;
  metadata?: UsageMetadata;
  hold: number;
  budgets: readonly BudgetQuote[];
}

export interface BudgetSnapshot {
  id: string;
  used: number;
  limit: number;
  remaining: number;
}

export interface AdmitInput extends TurnKey {
  trigger: TurnTrigger;
  modelId?: string;
  provider?: string;
  quote: UsageQuote;
  now: Date;
  pendingTtlMs: number;
}

export interface SettleInput extends TurnKey {
  credits: number;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  reasoningTokens?: number;
}

export interface UsageLedger extends HistoryApi {
  admit(input: AdmitInput): Promise<void>;
  /** Replace the pending deadline with a liability deadline for this attempt. */
  markLiable(input: TurnKey, liableTtlMs: number): Promise<void>;
  settle(input: SettleInput): Promise<void>;
  /** Only called if the provider never started, including a later hook denial. */
  release(input: TurnKey): Promise<void>;
  abandon(input: TurnKey): Promise<void>;
  budget(id: string): Promise<BudgetSnapshot>;
  releaseExpired(now: Date): Promise<{ released: number; kept: number }>;
}

export interface TurnKey {
  /** Identifies the exact reservation when a turn is retried or regenerated. */
  holdId: string;
  subjectId: string;
  agent: string;
  userMessageId: string;
}

export function turnKey(input: TurnKey): string {
  return JSON.stringify([input.subjectId, input.agent, input.userMessageId]);
}
