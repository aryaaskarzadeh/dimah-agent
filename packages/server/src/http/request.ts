import { validateUIMessages, type UIMessage } from "ai";
import { agentError } from "../error";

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
    if (message?.role === "user") {
      if (!message.id) break;
      return message.id;
    }
  }
  throw agentError(
    "MESSAGE_ID_REQUIRED",
    "The request has no user message id.",
  );
}

export async function readChatBody(request: Request): Promise<ChatRequestBody> {
  let body: unknown;
  try {
    body = (await request.json()) as unknown;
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

  if (messages.some((message) => message.role === "system")) {
    throw agentError(
      "INVALID_BODY",
      "System messages are reserved for the server.",
    );
  }

  return {
    messages,
    trigger: trigger ?? "submit-message",
  };
}
