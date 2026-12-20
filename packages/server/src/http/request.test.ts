import { describe, expect, it } from "vitest";
import { agentNameFromUrl, userMessageId } from "./request";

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
});

describe("agentNameFromUrl", () => {
  it("reads the last path segment", () => {
    expect(agentNameFromUrl("https://app.test/api/agent/support")).toBe(
      "support",
    );
  });
});
