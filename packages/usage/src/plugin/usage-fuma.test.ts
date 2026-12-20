import { dimahAgent } from "@dimah-agent/server";
import { PGlite } from "@electric-sql/pglite";
import { MockLanguageModelV4 } from "ai/test";
import { Kysely } from "kysely";
import { afterEach, describe, expect, it } from "vitest";
import { kyselyAdapter } from "../adapters/kysely";
import { AgentUsage } from "../fuma-db";
import { createFumaLedger } from "../store/fuma-ledger";
import { openUsageDatabase, pgliteDialect } from "../test/pglite";
import { usage } from "./usage";

function model(delayMs = 0) {
  return new MockLanguageModelV4({
    doGenerate: async () => {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      return {
        content: [{ type: "text", text: "ok" }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: {
          inputTokens: { total: 4, noCache: 4, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 1, text: 1, reasoning: 0 },
        },
        warnings: [],
      };
    },
    doStream: async () => {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      return {
        stream: new ReadableStream({
          start(controller) {
            controller.enqueue({ type: "stream-start", warnings: [] });
            controller.enqueue({ type: "text-start", id: "t1" });
            controller.enqueue({ type: "text-delta", id: "t1", delta: "ok" });
            controller.enqueue({ type: "text-end", id: "t1" });
            controller.enqueue({
              type: "finish",
              finishReason: { unified: "stop", raw: "stop" },
              usage: {
                inputTokens: {
                  total: 4,
                  noCache: 4,
                  cacheRead: 0,
                  cacheWrite: 0,
                },
                outputTokens: { total: 1, text: 1, reasoning: 0 },
              },
            });
            controller.close();
          },
        }),
      };
    },
  });
}

function request(
  messageId: string,
  trigger: "submit-message" | "regenerate-message" = "submit-message",
) {
  return new Request("https://app.test/api/agent/support", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      trigger,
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

describe("usage plugin on Postgres", () => {
  let close: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await close?.();
    close = undefined;
  });

  it("settles a finished stream through the FumaDB client", async () => {
    const database = await openUsageDatabase();
    close = database.close;
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          client: database.client,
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

    const response = await agents.handler(request("user-fuma-1"));
    expect(response.status).toBe(200);
    await response.text();
    await expect(
      agents.usage.budget({ id: "arya:month" }),
    ).resolves.toMatchObject({
      used: 8,
      remaining: 92,
    });
  });

  it("lets only one of two overlapping turns take the last credit", async () => {
    const database = await openUsageDatabase();
    close = database.close;
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model(40) } },
      plugins: [
        usage({
          client: database.client,
          quote: () => ({
            hold: 80,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: () => 8,
          canReadBudget: () => true,
        }),
      ],
    });

    const [first, second] = await Promise.all([
      agents.handler(request("race-a")),
      agents.handler(request("race-b")),
    ]);
    const statuses = [first.status, second.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 402]);
    const denied = first.status === 402 ? first : second;
    await expect(denied.json()).resolves.toMatchObject({
      code: "QUOTA_EXCEEDED",
    });
    await (first.status === 200 ? first : second).text();
  });

  it("refuses a replay of a settled submit and allows regenerate", async () => {
    const database = await openUsageDatabase();
    close = database.close;
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          client: database.client,
          quote: () => ({
            hold: 20,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: () => 8,
          canReadBudget: () => true,
        }),
      ],
    });

    const first = await agents.handler(request("same-user"));
    expect(first.status).toBe(200);
    await first.text();

    const replay = await agents.handler(request("same-user"));
    expect(replay.status).toBe(409);
    await expect(replay.json()).resolves.toMatchObject({
      code: "TURN_SETTLED",
    });

    const regenerated = await agents.handler(
      request("same-user", "regenerate-message"),
    );
    expect(regenerated.status).toBe(200);
    await regenerated.text();
    await expect(
      agents.usage.budget({ id: "arya:month" }),
    ).resolves.toMatchObject({ used: 16 });
  });

  it("refuses a second submit while the first hold is still open", async () => {
    const database = await openUsageDatabase();
    close = database.close;
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model(80) } },
      plugins: [
        usage({
          client: database.client,
          quote: () => ({
            hold: 20,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: () => 8,
          canReadBudget: () => true,
        }),
      ],
    });

    const firstPromise = agents.handler(request("open-turn"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    const second = await agents.handler(request("open-turn"));
    expect(second.status).toBe(409);
    await expect(second.json()).resolves.toMatchObject({
      code: "TURN_IN_PROGRESS",
    });
    const first = await firstPromise;
    expect(first.status).toBe(200);
    await first.text();
  });

  it("releases a pending hold when connect fails", async () => {
    const database = await openUsageDatabase();
    close = database.close;
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: {
        support: {
          model: model(),
          connect: () => {
            throw new Error("MCP is down.");
          },
        },
      },
      plugins: [
        usage({
          client: database.client,
          quote: () => ({
            hold: 80,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: () => 8,
          canReadBudget: () => true,
        }),
      ],
    });

    const response = await agents.handler(request("connect-fail"));
    expect(response.status).toBe(500);
    await expect(
      agents.usage.budget({ id: "arya:month" }),
    ).resolves.toMatchObject({ used: 0 });
  });

  it("denies the turn when the usage schema is missing", async () => {
    const pg = new PGlite();
    const db = new Kysely({ dialect: pgliteDialect(pg) });
    close = async () => {
      await db.destroy();
      await pg.close();
    };
    const client = AgentUsage.client(
      kyselyAdapter({ db, provider: "postgresql" }),
    );
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          client,
          quote: () => ({
            hold: 20,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: () => 8,
          canReadBudget: () => true,
        }),
      ],
    });

    const response = await agents.handler(request("no-schema"));
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      code: "STORE_UNAVAILABLE",
    });
  });

  it("releases an expired pending hold and keeps an expired liable hold", async () => {
    const database = await openUsageDatabase();
    close = database.close;
    const ledger = createFumaLedger(database.client, 1);
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: model() } },
      plugins: [
        usage({
          client: database.client,
          quote: () => ({
            hold: 20,
            budgets: [{ id: "arya:month", limit: 100 }],
          }),
          toCredits: () => 8,
          canReadBudget: () => true,
          pendingTtlMs: 1,
          liableTtlMs: 1,
        }),
      ],
    });

    await ledger.admit({
      subjectId: "arya",
      agent: "support",
      userMessageId: "pending-expired",
      trigger: "submit-message",
      quote: { hold: 20, budgets: [{ id: "arya:month", limit: 100 }] },
      now: new Date(Date.now() - 1_000),
      pendingTtlMs: 1,
    });
    await ledger.admit({
      subjectId: "arya",
      agent: "support",
      userMessageId: "liable-expired",
      trigger: "submit-message",
      quote: { hold: 20, budgets: [{ id: "arya:month", limit: 100 }] },
      now: new Date(),
      pendingTtlMs: 60_000,
    });
    await ledger.markLiable({
      subjectId: "arya",
      agent: "support",
      userMessageId: "liable-expired",
    });

    await new Promise((resolve) => setTimeout(resolve, 5));
    await expect(agents.usage.releaseExpired()).resolves.toEqual({
      released: 1,
      kept: 1,
    });
    await expect(
      agents.usage.budget({ id: "arya:month" }),
    ).resolves.toMatchObject({ used: 20 });
  });
});
