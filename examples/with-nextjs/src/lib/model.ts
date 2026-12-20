import { MockLanguageModelV4 } from "ai/test";

/** Offline stand-in so the example runs without a provider key. */
export function demoModel() {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: new ReadableStream({
        async start(controller) {
          controller.enqueue({ type: "stream-start", warnings: [] });
          controller.enqueue({ type: "text-start", id: "t1" });
          const text =
            "The support agent answered. Credits settle from this turn's usage.";
          for (const word of text.split(" ")) {
            controller.enqueue({
              type: "text-delta",
              id: "t1",
              delta: `${word} `,
            });
            await new Promise((resolve) => setTimeout(resolve, 40));
          }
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
    }),
  });
}
