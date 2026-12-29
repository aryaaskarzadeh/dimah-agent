/**
 * The error catalog as data, shared by the `ErrorCodeTable` component and by
 * the Markdown twin of a page. Keep this file free of JSX and of the `@/`
 * alias.
 */
import { SERVER_ERROR_STATUS, type ServerErrorCode } from "@dimah-agent/server";
import { USAGE_ERROR_STATUS, type UsageErrorCode } from "@dimah-agent/usage";

type ErrorCode = ServerErrorCode | UsageErrorCode;

const STATUS = { ...SERVER_ERROR_STATUS, ...USAGE_ERROR_STATUS };

/**
 * When each code is raised. Typed against both catalogs, so adding or
 * removing a code fails `check-types` until this list follows.
 */
export const WHEN = {
  SUBJECT_REQUIRED:
    "The caller has no session or the job has an empty subject ID.",
  AGENT_UNKNOWN: "The agent name is missing from the server configuration.",
  ROUTE_NOT_FOUND: "No route matches the request path.",
  MESSAGE_ID_REQUIRED:
    "The turn has no user message ID or the job has no `idempotencyKey`.",
  INVALID_BODY: "The JSON, trigger, or message list is invalid.",
  REQUEST_TOO_LARGE: "The request exceeds `maxRequestBodySize`.",
  UNSUPPORTED_MEDIA_TYPE: "The request needs `Content-Type: application/json`.",
  METHOD_NOT_ALLOWED: "The route does not accept this HTTP method.",
  STREAM_NOT_RESUMABLE: "The client requested `resume-stream`.",
  INTERNAL_ERROR: "An unexpected error occurred before streaming.",
  QUOTA_EXCEEDED: "A budget cannot cover the full hold.",
  TURN_IN_PROGRESS: "A turn with the same key is still open.",
  TURN_SETTLED: "The ledger already settled this turn.",
  STORE_UNAVAILABLE:
    "The ledger operation failed or the schema version differs.",
  QUOTE_INVALID:
    "Check the amounts, budget IDs, and return value of `toCredits`.",
  FORBIDDEN: "`canReadBudget` denied this budget read.",
} satisfies Record<ErrorCode, string>;

export type ErrorCodeTableProps = {
  /**
   * Only server codes, or only usage-plugin codes. Omit for every code.
   */
  raisedBy?: "server" | "usage";
};

export function catalogEntries(raisedBy: ErrorCodeTableProps["raisedBy"]) {
  const codes = Object.keys(STATUS) as ErrorCode[];
  return codes
    .filter((code) => {
      if (raisedBy === "server") return code in SERVER_ERROR_STATUS;
      if (raisedBy === "usage") return code in USAGE_ERROR_STATUS;
      return true;
    })
    .map((code) => ({ code, status: STATUS[code] }));
}

/**
 * The same table as Markdown, for the `.md` twin of a page and
 * `llms-full.txt`, where the component does not render.
 */
export function errorCodeTableMarkdown(
  raisedBy?: ErrorCodeTableProps["raisedBy"],
): string {
  const rows = catalogEntries(raisedBy).map((entry) => {
    const when = WHEN[entry.code].replaceAll("|", "\\|");
    return `| \`${entry.code}\` | ${entry.status} | ${when} |`;
  });
  return ["| Code | HTTP | When |", "| --- | --- | --- |", ...rows].join("\n");
}
