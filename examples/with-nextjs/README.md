# Next.js example

Workspace demo for `@dimah-agent/server` and `@dimah-agent/usage`. The app was created with `create-next-app` and [shadcn/ui](https://ui.shadcn.com). It depends on the workspace packages.

The browser uses `useChat`. `POST /api/agent/support` is `agents.handler`. Better Auth owns the session. `connect` opens the example MCP server with a subject token the library never sees. `policy` keeps `search_code` and drops `create_issue`. Usage tables live in in-process SQLite through Drizzle and better-sqlite3, matching the dimah-s3 local example. Production uses the app's Postgres or SQLite.

Without `OPENAI_API_KEY`, a local mock calls `search_code` so the MCP path still runs. Set `OPENAI_API_KEY` to use `gpt-4.1-mini`.

## Run

From the repo root:

```bash
pnpm install
pnpm --filter @dimah-agent/example-with-nextjs dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in as Arya. Each turn holds 80 credits against a monthly limit of 100. **Send two overlapping turns** starts two requests at once: one stream, one `QUOTA_EXCEEDED`. Restarting the dev server resets the in-process database.

`GET /api/agent/usage/budget?id=month:<userId>` is the usage plugin route, mounted on the same handler. The user id comes from the Better Auth session.

`db/usage.ts` is the Drizzle schema `pnpm db:generate` writes. Startup creates the usage tables with `migrate()` and the auth tables with Better Auth migrations on the same SQLite connection.

Copy `.env.example` when you want a real secret or a live model. The example runs locally without it.
