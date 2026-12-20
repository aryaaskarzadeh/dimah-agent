/**
 * The FumaDB CLI for `@dimah-agent/usage`. `generate` writes the Drizzle tables
 * to `db/usage.ts`; it needs the dialect, not a connection.
 *
 *   pnpm db:generate
 */
import { AgentUsage } from "@dimah-agent/usage";
import { drizzleAdapter } from "@dimah-agent/usage/adapters/drizzle";
import { runCli } from "@dimah-agent/usage/cli";

await runCli(
  AgentUsage.client(drizzleAdapter({ db: undefined, provider: "sqlite" })),
);
