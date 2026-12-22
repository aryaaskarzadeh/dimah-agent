import { dimahAgent } from "@dimah-agent/server";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { createMemoryLedger } from "../store/memory-ledger";
import { usage } from "./usage";

const tokenUsage = {
  inputTokens: {
    total: 4,
    noCache: 4,
    cacheRead: 0,
    cacheWrite: 0,
  },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

function model() {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text: "ok" }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: tokenUsage,
      warnings: [],
    }),
    doStream: async () => ({
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue({ type: "stream-start", warnings: [] });
          controller.enqueue({ type: "text-start", id: "t1" });
          controller.enqueue({ type: "text-delta", id: "t1", delta: "ok" });
          controller.enqueue({ type: "text-end", id: "t1" });
          controller.enqueue({
            type: "finish",
            finishReason: { unified: "stop", raw: "stop" },
            usage: tokenUsage,
          });
          controller.close();
        },
      }),
    }),
  });
}

function request(messageId: string) {
  return new Request("https://app.test/api/agent/support", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      trigger: "submit-message",
      messages: [
        {
          id: messageId,
          role: "user",
          parts: [{ type: "text", text: "hello" }],
        },
      ],
    }),
  });
}

describe("usage plugin", () => {
  it("refuses the turn before the stream when the hold does not fit", async () => {
    const ledger = createMemoryLedger();
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          ledger,
          quote: () => ({
            hold: 80,
            budgets: [{ id: "arya:month", limit: 50 }],
          }),
          toCredits: () => 10,
          canReadBudget: () => true,
        }),
      ],
    });

    const response = await agents.handler(request("user-1"));
    expect(response.status).toBe(402);
    await expect(response.json()).resolves.toMatchObject({
      code: "QUOTA_EXCEEDED",
    });
    await expect(ledger.budget("arya:month")).resolves.toMatchObject({
      used: 0,
    });
  });

  it("settles a finished stream from provider usage", async () => {
    const ledger = createMemoryLedger();
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          ledger,
          quote: () => ({
            hold: 80,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: ({ usage: tokens }) =>
            (tokens.inputTokens ?? 0) + (tokens.outputTokens ?? 0) * 4,
          canReadBudget: ({ subject, id }) => id === `${subject.id}:month`,
        }),
      ],
    });

    const response = await agents.handler(request("user-2"));
    expect(response.status).toBe(200);
    await response.text();
    await expect(ledger.budget("arya:month")).resolves.toMatchObject({
      used: 8,
    });
  });

  it("serves a budget the subject may read", async () => {
    const ledger = createMemoryLedger();
    await ledger.admit({
      subjectId: "arya",
      agent: "support",
      userMessageId: "seed",
      trigger: "generate",
      quote: { hold: 20, budgets: [{ id: "arya:month", limit: 100 }] },
      now: new Date(),
      pendingTtlMs: 60_000,
    });
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          ledger,
          quote: () => ({
            hold: 20,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: () => 1,
          canReadBudget: ({ subject, id }) => id === `${subject.id}:month`,
        }),
      ],
    });

    const allowed = await agents.handler(
      new Request("https://app.test/api/agent/usage/budget?id=arya:month"),
    );
    expect(allowed.status).toBe(200);
    await expect(allowed.json()).resolves.toMatchObject({
      id: "arya:month",
      used: 20,
    });

    const denied = await agents.handler(
      new Request("https://app.test/api/agent/usage/budget?id=other:month"),
    );
    expect(denied.status).toBe(403);
  });

  it("settles api.generate from provider usage", async () => {
    const ledger = createMemoryLedger();
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          ledger,
          quote: () => ({
            hold: 80,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: ({ usage: tokens }) =>
            (tokens.inputTokens ?? 0) + (tokens.outputTokens ?? 0) * 4,
          canReadBudget: () => true,
        }),
      ],
    });

    const result = await agents.api.generate({
      agent: "support",
      subject: { id: "arya" },
      prompt: "hello",
      idempotencyKey: "job-1",
    });
    expect(result.text).toBe("ok");
    await expect(ledger.budget("arya:month")).resolves.toMatchObject({
      used: 8,
    });
  });

  it("refuses a generate replay and a generate that does not fit", async () => {
    const ledger = createMemoryLedger();
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          ledger,
          quote: () => ({
            hold: 80,
            budgets: [{ id: "arya:month", limit: 80 }],
          }),
          toCredits: () => 8,
          canReadBudget: () => true,
        }),
      ],
    });

    await agents.api.generate({
      agent: "support",
      subject: { id: "arya" },
      prompt: "hello",
      idempotencyKey: "job-2",
    });
    await expect(
      agents.api.generate({
        agent: "support",
        subject: { id: "arya" },
        prompt: "hello",
        idempotencyKey: "job-2",
      }),
    ).rejects.toMatchObject({ code: "TURN_SETTLED" });
    await expect(
      agents.api.generate({
        agent: "support",
        subject: { id: "arya" },
        prompt: "hello",
        idempotencyKey: "job-3",
      }),
    ).rejects.toMatchObject({ code: "QUOTA_EXCEEDED" });
  });
});
