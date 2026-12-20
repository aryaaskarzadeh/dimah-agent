import { validateUIMessages, type UIMessage } from "ai";
import { agentError } from "../error";
import { readCappedBody } from "./body";

export type ChatTrigger =
  "submit-message" | "regenerate-message" | "resume-stream";

export interface ChatRequestBody {
  messages: UIMessage[];
  trigger: ChatTrigger;
}

/**
 * The user message id is the `id` of the last `user` message.
 * `body.id` is the chat id. The top-level `messageId` is unset on a normal send.
 */
export function userMessageId(messages: readonly UIMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role === "user" && message.id.length > 0) {
      return message.id;
    }
  }
  throw agentError(
    "MESSAGE_ID_REQUIRED",
    "The request has no user message id.",
  );
}

/** The agent name is the last path segment of `/api/agent/support`. */
export function agentNameFromUrl(url: string): string {
  const path = new URL(url).pathname;
  const segments = path.split("/").filter((segment) => segment.length > 0);
  const name = segments.at(-1);
  if (!name) throw agentError("AGENT_UNKNOWN", "The URL has no agent name.");
  return decodeURIComponent(name);
}

export async function readChatBody(
  request: Request,
  maxSize: number,
): Promise<ChatRequestBody> {
  const text = await readCappedBody(request, maxSize);
  let body: unknown;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    throw agentError("INVALID_BODY", "The request body is not JSON.");
  }
  if (typeof body !== "object" || body === null) {
    throw agentError("INVALID_BODY", "The request body is not an object.");
  }
  const record = body as Record<string, unknown>;
  const trigger = record.trigger;
  if (
    trigger !== undefined &&
    trigger !== "submit-message" &&
    trigger !== "regenerate-message" &&
    trigger !== "resume-stream"
  ) {
    throw agentError("INVALID_BODY", "The request trigger is not recognized.");
  }

  let messages: UIMessage[];
  try {
    messages = await validateUIMessages({ messages: record.messages });
  } catch {
    throw agentError("INVALID_BODY", "The request messages are not valid.");
  }

  return {
    messages,
    trigger: trigger ?? "submit-message",
  };
}
