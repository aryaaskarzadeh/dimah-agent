import type { TurnTrigger } from "@dimah-agent/server";

export interface BudgetQuote {
  id: string;
  limit: number;
}

export interface UsageQuote {
  hold: number;
  budgets: readonly BudgetQuote[];
}

export interface BudgetSnapshot {
  id: string;
  used: number;
  limit: number;
  remaining: number;
}

export interface AdmitInput {
  subjectId: string;
  agent: string;
  userMessageId: string;
  trigger: TurnTrigger;
  quote: UsageQuote;
  now: Date;
  pendingTtlMs: number;
}

export interface SettleInput {
  subjectId: string;
  agent: string;
  userMessageId: string;
  credits: number;
  inputTokens: number;
  outputTokens: number;
}

export interface UsageLedger {
  admit(input: AdmitInput): Promise<void>;
  markLiable(input: TurnKey): Promise<void>;
  settle(input: SettleInput): Promise<void>;
  release(input: TurnKey): Promise<void>;
  abandon(input: TurnKey): Promise<void>;
  budget(id: string): Promise<BudgetSnapshot>;
  releaseExpired(
    now: Date,
    liableTtlMs: number,
  ): Promise<{ released: number; kept: number }>;
}

export interface TurnKey {
  subjectId: string;
  agent: string;
  userMessageId: string;
}

export function turnKey(input: TurnKey): string {
  return `${input.subjectId}\0${input.agent}\0${input.userMessageId}`;
}
