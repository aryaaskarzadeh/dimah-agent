import { createHmac, timingSafeEqual } from "node:crypto";
import { EXAMPLE_AUTH_SECRET } from "./session";

function mac(userId: string) {
  return createHmac("sha256", EXAMPLE_AUTH_SECRET).update(userId).digest("hex");
}

/** Server-only MCP credential for this subject. The library never sees it. */
export function mcpToken(userId: string) {
  return `${userId}.${mac(userId)}`;
}

export function userIdFromMcpToken(token: string | undefined) {
  if (!token) return undefined;
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return undefined;
  const userId = token.slice(0, separator);
  const digest = token.slice(separator + 1);
  const expected = mac(userId);
  const left = Buffer.from(digest);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return undefined;
  }
  return userId;
}
