import { agentError } from "../error";

export type ChatTrigger =
  "submit-message" | "regenerate-message" | "resume-stream";

export interface ChatRequestBody {
  messages: ChatMessage[];
  trigger: ChatTrigger;
}

export interface ChatMessage {
  id?: string;
  role?: string;
  parts?: unknown;
}

/**
 * The user message id is the `id` of the last `user` message.
 * `body.id` is the chat id. The top-level `messageId` is unset on a normal send.
 */
export function userMessageId(messages: readonly ChatMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (
      message?.role === "user" &&
      typeof message.id === "string" &&
      message.id.length > 0
    ) {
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

export async function readChatBody(request: Request): Promise<ChatRequestBody> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw agentError("INVALID_BODY", "The request body is not JSON.");
  }
  if (typeof body !== "object" || body === null) {
    throw agentError("INVALID_BODY", "The request body is not an object.");
  }
  const record = body as Record<string, unknown>;
  if (!Array.isArray(record.messages)) {
    throw agentError("INVALID_BODY", "The request body has no messages array.");
  }
  const trigger = record.trigger;
  if (
    trigger !== undefined &&
    trigger !== "submit-message" &&
    trigger !== "regenerate-message" &&
    trigger !== "resume-stream"
  ) {
    throw agentError("INVALID_BODY", "The request trigger is not recognized.");
  }
  return {
    messages: record.messages as ChatMessage[],
    trigger: trigger ?? "submit-message",
  };
}
