import { describe, expect, it } from "vitest";
import { userMessageId } from "./request";

describe("userMessageId", () => {
  it("reads the last user message id, not the chat id", () => {
    expect(
      userMessageId([
        { id: "user-1", role: "user", parts: [] },
        { id: "assistant-1", role: "assistant", parts: [] },
        { id: "user-2", role: "user", parts: [] },
      ]),
    ).toBe("user-2");
  });

  it("denies a history with no user message id", () => {
    expect(() =>
      userMessageId([{ id: "assistant-1", role: "assistant", parts: [] }]),
    ).toThrow(/MESSAGE_ID_REQUIRED|user message id/);
  });

  it("never substitutes an earlier id when the last user id is empty", () => {
    expect(() =>
      userMessageId([
        { id: "previous", role: "user", parts: [] },
        { id: "", role: "user", parts: [] },
      ]),
    ).toThrow(/user message id/);
  });
});
