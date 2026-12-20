import { dimahAgent } from "@dimah-agent/server";
import { usage } from "@dimah-agent/usage";
import { jsonSchema } from "ai";
import { usageClient } from "./db";
import { demoModel } from "./model";
import { MONTHLY_LIMIT, readSubjectId, TURN_HOLD } from "./session";

export { MONTHLY_LIMIT, TURN_HOLD };

export function monthBudget(subjectId: string) {
  return `month:${subjectId}`;
}

const globalForAgents = globalThis as typeof globalThis & {
  agents?: ReturnType<typeof createAgents>;
};

async function createAgents() {
  const client = await usageClient();
  return dimahAgent({
    resolveSubject({ request }) {
      const id = readSubjectId(request.headers.get("cookie"));
      return id ? { id } : null;
    },
    agents: {
      support: {
        model: demoModel(),
        connect: () => ({
          tools: {
            search_code: {
              description: "Search the repository.",
              inputSchema: jsonSchema({
                type: "object",
                properties: { query: { type: "string" } },
              }),
            },
            create_issue: {
              description: "Open an issue.",
              inputSchema: jsonSchema({
                type: "object",
                properties: { title: { type: "string" } },
              }),
            },
          },
        }),
        policy: () => ({ tools: ["search_code"] }),
      },
    },
    plugins: [
      usage({
        client,
        quote: ({ subject }) => ({
          hold: TURN_HOLD,
          budgets: [{ id: monthBudget(subject.id), limit: MONTHLY_LIMIT }],
        }),
        toCredits: ({ usage: tokens }) =>
          (tokens.inputTokens ?? 0) + (tokens.outputTokens ?? 0) * 4,
        canReadBudget: ({ subject, id }) => id === monthBudget(subject.id),
      }),
    ],
  });
}

export function getAgents() {
  globalForAgents.agents ??= createAgents();
  return globalForAgents.agents;
}
