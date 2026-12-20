# Next.js example

Workspace demo for `@dimah-agent/server` and `@dimah-agent/usage`. The app was created with `create-next-app` and [shadcn/ui](https://ui.shadcn.com). It depends on the workspace packages.

The browser uses `useChat`. `POST /api/agent/support` is `agents.handler`. A demo cookie stands in for the app session. Usage tables live in in-process SQLite through Drizzle and better-sqlite3, matching the dimah-s3 local example. Production uses the app's Postgres or SQLite.

The model is a local mock. Swap `demoModel()` in `src/lib/model.ts` for a provider model when you want a live call.

## Run

From the repo root:

```bash
pnpm install
pnpm --filter @dimah-agent/example-with-nextjs dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in as Arya. Each turn holds 80 credits against a monthly limit of 100. **Send two overlapping turns** starts two requests at once: one stream, one `QUOTA_EXCEEDED`. Restarting the dev server resets the in-process database.

`GET /api/agent/usage/budget?id=month:arya` is the usage plugin route, mounted on the same handler.

`db/usage.ts` is the Drizzle schema `pnpm db:generate` writes. Startup creates the tables with `migrate()` on the same SQLite connection.
