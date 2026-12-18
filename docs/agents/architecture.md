# Architecture

Settled product shape for dimah-agent. Read this before adding a package or a feature. Details of implementation are discussed against this file, not invented beside it.

dimah-s3 and Better Auth are the reference for taste: one server instance, a small public surface, policy in the app, schema in the app's database, stable error codes. Copy a piece of that architecture only when this file says the gate needs it.

## What this is

A server gate around one model turn. The turn already runs on the AI SDK. Two things about that turn are still wrong in every app that writes them by hand:

1. Quota is checked, then the model is called. Two overlapping requests both pass the check and both spend.
2. One route filters MCP tools. The next route passes the full tool list, and a plan sees a tool it should not.

The gate makes the safe path the only path. The stream does not start unless every budget for the turn reserved in one transaction. The model does not see a tool the agent policy did not name. A storage failure denies the turn.

That is worth a library because a helper beside `streamText` gets skipped by the next route, and a server job then grows a second ledger. `handler` and `api` both go through one internal begin path.

## What to use, and not rebuild

| Concern                                            | Use                                                                                                                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model call, tool loop, UI message stream           | `ai` (AI SDK 7): `streamText`, `totalUsage`, `createUIMessageStreamResponse`, `toUIMessageStream`                                                                                           |
| MCP client and tool schemas                        | `@ai-sdk/mcp`                                                                                                                                                                               |
| Browser chat                                       | `useChat` with `DefaultChatTransport` pointed at the gate's URL                                                                                                                             |
| Login and orgs                                     | The app. `resolveSubject` reads the session. Better Auth is the expected example, not a dependency.                                                                                         |
| This product is itself an MCP server               | `@better-auth/mcp`. Out of scope for this library.                                                                                                                                          |
| Traces                                             | AI SDK telemetry, or Langfuse. Not a ledger.                                                                                                                                                |
| Boolean plan features ("this org has agents")      | The app's entitlements, read inside `policy`. `@byo-oss/entitlements` can sit beside the gate. It cannot hold and release a credit reservation. Do not put token credits in `consumeUsage`. |
| Shared gateway for many products and coding agents | LiteLLM, as the source of truth for that deployment. Do not also budget in this library. This library is the in-app deployment, where the user id lives in the app database.                |

Do not depend on `mcp-usage-control`, OpenMeter, Overwatch, or `multi-tenant-mcp`. The four accounting rules below are taken from the reservation model those projects describe. Their stores are not this ledger.

Do not build: an agent loop, a second chat protocol, an MCP client, an OAuth server, a price catalog, an entitlement or plan engine, a plugin system, a typed browser client, a React package, framework adapters, a CLI, per-tool holds, or human approval of tools (`needsApproval` is already in the AI SDK).

A model price list rots monthly. The app passes `toCredits(totalUsage) → integer`. The app passes budget ids and limits. The gate does not know Stripe.

## Shape worth taking

These are the Better Auth / dimah-s3 pieces the gate needs.

- One instance, created once in the app.
- `handler(request) → Response`. The agent name comes from the URL (`/api/agent/support`). The request body is the AI SDK chat body. The response is the AI SDK UI message stream.
- `api` for in-process calls that must hit the same ledger: `generate`, `budget`, `releaseExpired`. A job must not fake a `Request`, and it must not call `streamText` on its own.
- Tables in the app's database. The library owns the SQL, including the reserve statement. A generated ORM copy can come later. The statement is the product, not a suggested migration.
- Stable codes: `QUOTA_EXCEEDED`, `SUBJECT_REQUIRED`, `AGENT_UNKNOWN`. A quota refusal is a JSON body before any stream byte.

These pieces do not earn a place yet: plugins, `$Infer` route maps, a `createClient`, React hooks, per-framework adapter packages, a docs bundle inside the package.

The workspace root is private and named `dimah-agent-workspace`. The published npm package is `dimah-agent`, added as one package under `packages/`. Do not add `core`, `server`, and `db` as separate packages. Split only when a second consumer-facing surface exists.

The docs app is an `apps/` member and is built after the package works. Examples land when there is a call to show.

## App surface

Sketch of the intended call, not an implementation.

```ts
export const gate = createAgentGate({
  database,
  async resolveSubject({ request }) {
    const session = await auth.api.getSession({ headers: request.headers });
    return session ? { id: session.user.id } : null;
  },
  agents: {
    support: {
      model: openai("gpt-4.1-mini"),
      async connect({ subject }) {
        const token = await githubToken(subject.id);
        if (!token) return { tools: {} };
        const mcp = await createMCPClient({
          transport: {
            type: "http",
            url: "https://api.github.com/mcp",
            headers: { Authorization: `Bearer ${token}` },
          },
        });
        return { tools: await mcp.tools(), close: () => mcp.close() };
      },
      async policy({ subject }) {
        const plan = await getPlan(subject.id);
        return {
          tools: plan.pro
            ? ["search_code", "get_file", "create_issue"]
            : ["search_code", "get_file"],
          hold: 200,
          budgets: [
            { id: monthBudget(subject.id), limit: plan.monthlyCredits },
          ],
        };
      },
      toCredits(usage) {
        return usage.inputTokens * 1 + usage.outputTokens * 4;
      },
    },
  },
});

// app/api/agent/[agent]/route.ts
export const POST = gate.handler;
```

The browser stays on `useChat`. The UI reads remaining credit with `gate.api.budget({ id })`, using the same id the app put in `policy`. A server job uses `gate.api.generate({ agent, subject, prompt })`.

`connect` attaches the MCP credential. The gate does not see a raw token and does not store one. `policy.tools` is the allow list. The gate deletes every other tool from the object before `streamText`. `activeTools` alone is not enough: `prepareStep` can turn a tool back on in a later step. If the app supplies `prepareStep`, the gate wraps it and intersects the allow list on every step.

`hold` is an integer credit ceiling for the whole turn, including any tool the app wants to price. One hold covers the `streamText` call. There is no per-tool reservation in the first version.

## The turn

1. Idempotency key is `(subject, agent, userMessageId)`. The chat id is not a key: one chat has many turns. A retry of the same user message returns the existing hold. A body with no user message id is denied, otherwise every retry spends again.
2. Reserve every budget in one transaction, or none. Lock budgets in `budget_id` order.

```sql
INSERT INTO usage_budget (budget_id, used, limit_credits)
VALUES ($id, $hold, $limit)
ON CONFLICT (budget_id) DO UPDATE
SET used = usage_budget.used + $hold,
    limit_credits = EXCLUDED.limit_credits
WHERE usage_budget.used + $hold <= EXCLUDED.limit_credits
RETURNING used;
```

An empty `RETURNING` rolls the transaction back. The upsert also writes the latest limit, so a plan change applies on the next turn.

3. The hold becomes `liable`, and only then does `streamText` start.
4. Settle from `totalUsage` (the sum of every step). Inside `onEnd`, `usage` is the last step only. `toCredits` converts that total. The unused remainder of the hold is released. Close the MCP client on the way out.
5. If the process dies after the provider accepted the call and `totalUsage` never arrives, the full hold stays. Refunding it would erase spend that may already have happened. `releaseExpired` releases holds that are still pending: the provider was never called. The app runs it from a cron.

Rules:

1. All budgets for the turn reserve together, or none do.
2. A pending hold expires by releasing. A liable hold expires by keeping the full amount.
3. Replay of `(subject, agent, userMessageId)` does not reserve twice.
4. A storage error is a denial.

## Tables

- `usage_budget` — app-defined id, `used`, `limit`
- `usage_hold` — idempotency key, subject, agent, status (`pending`, `liable`, `settled`, `released`), reserved and settled amounts, token counts, tool names offered and called
- `usage_hold_budget` — each budget's share of a hold

The first database adapter is Postgres. An in-memory store exists for tests of the race. Do not ship a second ORM.

## Public surface of the first package

`createAgentGate`, `handler`, `api.generate`, `api.budget`, `api.releaseExpired`, the three tables, and the error codes. `handler` returns a standard `Response`, so a Next.js App Router route can export it directly.

Build output, when the package is added, follows the dimah-s3 library setup already in `tooling/`: tsdown for the JavaScript, `tsc` for declarations, then `tooling/tsdown-config/dts-extensions.mjs` so relative imports in `.d.ts` files carry `.js` extensions.

## Open

Not decided. Do not treat a guess as a decision. Discuss these against this file and then write the result here.

- HTTP status for each error code. Quota-before-stream as JSON is settled. The status number is not.
- Which AI SDK 7 request field is the user message id. `useChat` sends one. Pin the field from the installed SDK, not from memory.
- The `database` value: a `pg` / `postgres.js` pool, or a `transaction` callback the app already has. Whether a Drizzle table definition ships next to the SQL.
- How `connect().close` runs when the client aborts the stream after the provider has started.
- Whether `api.generate` ships in the same change as `handler`, or the HTTP door lands first. Both must call the same begin path whenever both exist.
- The docs app's stack. Decide when `apps/` gets a package, not before.
