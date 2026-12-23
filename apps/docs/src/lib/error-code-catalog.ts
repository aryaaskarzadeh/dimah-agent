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
    "The request has no subject. `resolveSubject` returned `null`.",
  AGENT_UNKNOWN: "The URL names an agent that is not on the instance.",
  ROUTE_NOT_FOUND: "No handler route matches the request.",
  MESSAGE_ID_REQUIRED:
    "The body has no user message id, or `generate` has no `idempotencyKey`.",
  INVALID_BODY:
    "The body is not JSON, or `messages` failed `validateUIMessages`.",
  REQUEST_TOO_LARGE: "The request body is larger than `maxRequestBodySize`.",
  UNSUPPORTED_MEDIA_TYPE: "The body is not `application/json`.",
  METHOD_NOT_ALLOWED: "The route does not serve this HTTP method.",
  STREAM_NOT_RESUMABLE:
    "The body asked to resume a stream. This handler does not.",
  INTERNAL_ERROR: "The turn failed for a reason that is not a catalog code.",
  QUOTA_EXCEEDED: "A budget cannot cover this turn's hold.",
  TURN_IN_PROGRESS:
    "A hold for this subject, agent, and user message is still open.",
  TURN_SETTLED:
    "This user message already settled. A retry does not spend again.",
  STORE_UNAVAILABLE: "The usage store failed. The turn is denied.",
  QUOTE_INVALID:
    "`quote` or `toCredits` returned a value the ledger cannot use.",
  FORBIDDEN: "`canReadBudget` refused this budget id.",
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
  return ["| `code` | HTTP | When |", "| --- | --- | --- |", ...rows].join(
    "\n",
  );
}
