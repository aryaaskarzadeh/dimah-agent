import { jsonSchema } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { z } from "zod";
import { createAgentEndpoint } from "./http/create-endpoint";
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

  it("only starts configured agents on both entry points", async () => {
    const admit = vi.fn();
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: {},
      plugins: [{ id: "observe", hooks: { admit } }],
    });
    for (const agent of ["constructor", "toString", "__proto__", "%zz"]) {
      const response = await agents.handler(chatRequest(agent));
      expect(response.status).toBe(404);
      await expect(response.json()).resolves.toMatchObject({
        code: "AGENT_UNKNOWN",
      });
      await expect(
        agents.api.generate({
          agent,
          subject: { id: "arya" },
          prompt: "hi",
          idempotencyKey: "job",
        }),
      ).rejects.toMatchObject({ code: "AGENT_UNKNOWN" });
    }
    expect(admit).not.toHaveBeenCalled();
  });

  it("validates and types plugin inputs and rejects an empty subject id", async () => {
    let subjectId = "arya";
    const save = createAgentEndpoint(
      "/notes/save",
      {
        method: "POST",
        query: z.object({ id: z.coerce.number() }),
        body: z.object({ text: z.string().trim() }),
      },
      ({ query, body }) => {
        expectTypeOf(query.id).toEqualTypeOf<number>();
        expectTypeOf(body.text).toEqualTypeOf<string>();
        return { id: query.id, text: body.text };
      },
    );
    const agents = dimahAgent({
      resolveSubject: () => ({ id: subjectId }),
      agents: { support: { model: textModel("hi") } },
      plugins: [{ id: "notes", endpoints: { save } }],
    });
    const send = (body: string) =>
      agents.handler(
        new Request("https://app.test/api/agent/notes/save?id=2", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
        }),
      );
    const valid = JSON.stringify({ text: " hi " });
    await expect((await send(valid)).json()).resolves.toEqual({
      id: 2,
      text: "hi",
    });
    for (const body of ["{", "{}"]) {
      const response = await send(body);
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        code: "INVALID_BODY",
      });
    }
    subjectId = "";
    expect((await send(valid)).status).toBe(401);
    expect((await agents.handler(chatRequest())).status).toBe(401);
  });

  it("does not let a plugin POST shadow the turn route", () => {
    const shadow = createAgentEndpoint(
      "/notes",
      { method: "POST" },
      () => ({}),
    );
    expect(() =>
      dimahAgent({
        resolveSubject: () => null,
        agents: {},
        plugins: [{ id: "notes", endpoints: { shadow } }],
      }),
    ).toThrow(/conflicts/);
  });

  it("releases admitted plugins in reverse and always closes the connection", async () => {
    const events: string[] = [];
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: {
        support: {
          model: textModel("unused"),
          connect: () => ({
            tools: {},
            close() {
              events.push("close");
            },
          }),
          policy() {
            throw new Error("policy unavailable");
          },
        },
      },
      plugins: [
        {
          id: "first",
          hooks: {
            release() {
              events.push("first");
            },
          },
        },
        {
          id: "second",
          hooks: {
            release() {
              events.push("second");
              throw new Error("cleanup failed");
            },
          },
        },
      ],
    });
    expect((await agents.handler(chatRequest())).status).toBe(500);
    expect(events).toEqual(["second", "first", "close"]);
  });

  it("abandons a failed stream with no usage and closes once", async () => {
    const close = vi.fn();
    const abandon = vi.fn();
    const settle = vi.fn();
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: {
        support: {
          model: new MockLanguageModelV4({
            doStream: async () => {
              throw new Error("no output");
            },
          }),
          connect: () => ({ tools: {}, close }),
        },
      },
      plugins: [{ id: "observer", hooks: { settle, abandon } }],
    });
    const response = await agents.handler(chatRequest());
    await response.text();
    await vi.waitFor(() => expect(close).toHaveBeenCalledTimes(1));
    expect(abandon).toHaveBeenCalledTimes(1);
    expect(settle).not.toHaveBeenCalled();
  });

  it("settles completed steps on abort and keeps their usage details", async () => {
    const controller = new AbortController();
    const close = vi.fn();
    const settle = vi.fn();
    const abandon = vi.fn();
    let call = 0;
    const model = new MockLanguageModelV4({
      doStream: async () => ({
        stream: new ReadableStream({
          start(stream) {
            if (++call === 2) {
              controller.abort();
            } else {
              stream.enqueue({ type: "stream-start", warnings: [] });
              stream.enqueue({
                type: "tool-call",
                toolCallId: "first",
                toolName: "search",
                input: "{}",
              });
              stream.enqueue({
                type: "finish",
                finishReason: { unified: "tool-calls", raw: "tool-calls" },
                usage: {
                  inputTokens: {
                    total: 4,
                    noCache: 3,
                    cacheRead: 1,
                    cacheWrite: 0,
                  },
                  outputTokens: { total: 2, text: 1, reasoning: 1 },
                },
              });
            }
            stream.close();
          },
        }),
      }),
    });
    const agents = dimahAgent({
      resolveSubject: () => ({ id: "arya" }),
      agents: {
        support: {
          model,
          connect: () => ({
            tools: {
              search: { inputSchema: z.object({}), execute: async () => "ok" },
            },
            close,
          }),
          policy: () => ({ tools: ["search"] }),
        },
      },
      plugins: [{ id: "observer", hooks: { settle, abandon } }],
    });
    const response = await agents.handler(
      new Request(chatRequest(), { signal: controller.signal }),
    );
    await response.text();
    expect(call).toBe(2);
    expect(settle).toHaveBeenCalledTimes(1);
    expect(settle.mock.calls[0]?.[0]).toMatchObject({
      usage: {
        inputTokens: 4,
        outputTokens: 2,
        totalTokens: 6,
        inputTokenDetails: { cacheReadTokens: 1 },
        outputTokenDetails: { reasoningTokens: 1 },
      },
    });
    expect(abandon).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledTimes(1);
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
  it("runs remaining settlement hooks when an observer fails", async () => {
    const close = vi.fn();
    const settle = vi.fn();
    const abandon = vi.fn();
    const agents = dimahAgent({
      resolveSubject: () => null,
      agents: {
        support: {
          model: textModel("ok"),
          connect: () => ({ tools: {}, close }),
        },
      },
      plugins: [
        {
          id: "observer",
          hooks: {
            settle() {
              throw new Error("observer failed");
            },
          },
        },
        { id: "ledger", hooks: { settle, abandon } },
      ],
    });
    await expect(
      agents.api.generate({
        agent: "support",
        subject: { id: "arya" },
        prompt: "hello",
        idempotencyKey: "job",
      }),
    ).rejects.toThrow("observer failed");
    expect(settle).toHaveBeenCalledTimes(1);
    expect(abandon).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledTimes(1);
  });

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
