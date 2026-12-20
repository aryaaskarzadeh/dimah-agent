# @dimah-agent/usage

The usage plugin for `@dimah-agent/server`. It reserves every budget for a turn before the model is called, then settles from provider usage.

```ts
import { dimahAgent } from "@dimah-agent/server";
import { AgentUsage, usage } from "@dimah-agent/usage";
import { drizzleAdapter } from "@dimah-agent/usage/adapters/drizzle";

const client = AgentUsage.client(
  drizzleAdapter({ db, provider: "postgresql" }),
);

export const agents = dimahAgent({
  resolveSubject,
  agents: { support: { model, policy } },
  plugins: [
    usage({
      client,
      quote: ({ subject }) => ({
        hold: 200,
        budgets: [{ id: `month:${subject.id}`, limit: 1000 }],
      }),
      toCredits: ({ usage }) =>
        (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0) * 4,
      canReadBudget: ({ subject, id }) => id === `month:${subject.id}`,
    }),
  ],
});
```

`GET /api/agent/usage/budget?id=` returns the budget when `canReadBudget` allows it. `agents.usage.budget({ id })` stays the in-process call and does not use that check.

The app does not install `fumadb`. Generate the schema with `runCli` from `@dimah-agent/usage/cli`, or call `migrate(client)` with the Kysely adapter. Postgres and SQLite both hold the reservation. The first production database is Postgres.
