import { AgentError } from "@dimah-agent/server";

export const USAGE_ERROR_STATUS = {
  QUOTA_EXCEEDED: 402,
  TURN_IN_PROGRESS: 409,
  TURN_SETTLED: 409,
  STORE_UNAVAILABLE: 503,
  QUOTE_INVALID: 500,
  FORBIDDEN: 403,
} as const;

export type UsageErrorCode = keyof typeof USAGE_ERROR_STATUS;

export function usageError(
  code: UsageErrorCode,
  message?: string,
  cause?: unknown,
): AgentError {
  return new AgentError(code, USAGE_ERROR_STATUS[code], message, { cause });
}

/** Credits are non-negative safe integers. */
export function assertCredits(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw usageError(
      "QUOTE_INVALID",
      `${label} must be a non-negative safe integer.`,
    );
  }
  return value;
}

export function asNumber(value: unknown): number {
  if (
    typeof value === "bigint" ||
    typeof value === "number" ||
    (typeof value === "string" && /^\d+$/.test(value))
  ) {
    const credits = Number(value);
    if (Number.isSafeInteger(credits) && credits >= 0) return credits;
  }
  throw usageError("STORE_UNAVAILABLE", "The stored credit amount is invalid.");
}
