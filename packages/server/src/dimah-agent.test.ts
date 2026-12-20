import { jsonSchema } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { dimahAgent } from "./dimah-agent";
import { AgentError } from "./error";
import type { AgentPlugin } from "./plugin/types";

function textModel(text: string) {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: {
        inputTokens: { total: 3, noCache: 3, cacheRead: 0, cacheWrite: 0 },
        outputTokens: { total: 2, text: 2, reasoning: 0 },
      },
      warnings: [],
    }),
    doStream: async () => ({
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue({ type: "stream-start", warnings: [] });
          controller.enqueue({ type: "text-start", id: "t1" });
          controller.enqueue({ type: "text-delta", id: "t1", delta: text });
          controller.enqueue({ type: "text-end", id: "t1" });
          controller.enqueue({
            type: "finish",
            finishReason: { unified: "stop", raw: "stop" },
            usage: {
              inputTokens: {
                total: 3,
                noCache: 3,
                cacheRead: 0,
                cacheWrite: 0,
              },
              outputTokens: { total: 2, text: 2, reasoning: 0 },
            },
          });
          controller.close();
        },
      }),
    }),
  });
}

function chatRequest(agent = "support") {
  return new Request(`https://app.test/api/agent/${agent}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id: "chat-1",
      trigger: "submit-message",
      messages: [
        {
          id: "user-1",
          role: "user",
          parts: [{ type: "text", text: "hello" }],
        },
      ],
    }),
  });
}

describe("dimahAgent handler", () => {
  it("denies a request with no subject before any stream byte", async () => {
    const agents = dimahAgent({
      resolveSubject: () => null,
      agents: { support: { model: textModel("hi") } },
    });
    const response = await agents.handler(chatRequest());
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "SUBJECT_REQUIRED",
    });
  });

  it("lists the turn route at runtime", () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hi") } },
    });
    expect(agents.routes).toEqual([
      { method: "POST", path: "/api/agent/:agent" },
    ]);
  });

  it("mounts a plugin endpoint under the plugin id", async () => {
    const { createAgentEndpoint } = await import("./http/create-endpoint");
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hi") } },
      plugins: [
        {
          id: "audit",
          endpoints: {
            ping: createAgentEndpoint(
              "/audit/ping",
              { method: "GET" },
              (ctx) => ({ subject: ctx.subject.id }),
            ),
          },
        },
      ],
    });
    expect(agents.routes).toContainEqual({
      method: "GET",
      path: "/api/agent/audit/ping",
    });
    const response = await agents.handler(
      new Request("https://app.test/api/agent/audit/ping"),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ subject: "arya" });
  });

  it("returns a JSON error when no route matches", async () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hi") } },
    });
    const response = await agents.handler(
      new Request("https://app.test/api/other/support", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      code: "ROUTE_NOT_FOUND",
    });
  });

  it("denies an unknown agent", async () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hi") } },
    });
    const response = await agents.handler(chatRequest("billing"));
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      code: "AGENT_UNKNOWN",
    });
  });

  it("streams a turn for a signed-in subject", async () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hello from the model") } },
    });
    const response = await agents.handler(chatRequest());
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain("hello from the model");
  });

  it("does not offer a tool the policy left out", async () => {
    const model = textModel("ok");
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: {
        support: {
          model,
          connect: () => ({
            tools: {
              search_code: {
                description: "search",
                inputSchema: jsonSchema({ type: "object", properties: {} }),
              },
              create_issue: {
                description: "create",
                inputSchema: jsonSchema({ type: "object", properties: {} }),
              },
            },
          }),
          policy: () => ({ tools: ["search_code"] }),
        },
      },
    });
    const response = await agents.handler(chatRequest());
    expect(response.status).toBe(200);
    await response.text();
    const offered = model.doStreamCalls[0]?.tools?.map((tool) => tool.name);
    expect(offered).toEqual(["search_code"]);
  });

  it("rejects a body that is not JSON", async () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hi") } },
    });
    const response = await agents.handler(
      new Request("https://app.test/api/agent/support", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: "hello",
      }),
    );
    expect(response.status).toBe(415);
    await expect(response.json()).resolves.toMatchObject({
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
  });

  it("rejects a body over the size cap", async () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hi") } },
      maxRequestBodySize: 32,
    });
    const response = await agents.handler(chatRequest());
    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toMatchObject({
      code: "REQUEST_TOO_LARGE",
    });
  });

  it("rejects messages that are not UI messages", async () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("hi") } },
    });
    const response = await agents.handler(
      new Request("https://app.test/api/agent/support", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: [{ id: "user-1", role: "user" }],
        }),
      }),
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "INVALID_BODY",
    });
  });

  it("lets a plugin deny the turn before the model is called", async () => {
    const model = textModel("nope");
    const deny: AgentPlugin = {
      id: "usage",
      errorCodes: { QUOTA_EXCEEDED: 402 },
      hooks: {
        admit() {
          throw new AgentError("QUOTA_EXCEEDED", 402);
        },
      },
    };
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model } },
      plugins: [deny],
    });
    const response = await agents.handler(chatRequest());
    expect(response.status).toBe(402);
    expect(model.doStreamCalls).toHaveLength(0);
  });
});

describe("dimahAgent api.generate", () => {
  it("runs the same admission path and returns text", async () => {
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: { support: { model: textModel("generated") } },
    });
    const result = await agents.api.generate({
      agent: "support",
      subject: { id: "arya" },
      prompt: "hello",
      idempotencyKey: "job-1",
    });
    expect(result.text).toBe("generated");
  });
});
