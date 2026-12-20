import { createCli } from "fumadb/cli";
import type { AgentUsageClient } from "./fuma-db";

export { generateSchema } from "fumadb";

declare const __DIMAH_AGENT_USAGE_VERSION__: string;

type CliClient = Extract<
  Parameters<typeof createCli>[0]["db"],
  readonly unknown[]
>[number];

/** FumaDB CLI for the usage schema. `generate` writes Drizzle or Prisma. `migrate` creates tables with Kysely. */
export function runCli(
  clients: AgentUsageClient | readonly CliClient[],
  argv?: string[],
): Promise<void> {
  const list = Array.isArray(clients)
    ? (clients as readonly CliClient[])
    : null;
  const { main } = createCli(
    list
      ? {
          db: [...list],
          command: "dimah-agent-usage",
          description: "FumaDB CLI for @dimah-agent/usage",
          version: __DIMAH_AGENT_USAGE_VERSION__,
        }
      : {
          db: clients as AgentUsageClient,
          command: "dimah-agent-usage",
          description: "FumaDB CLI for @dimah-agent/usage",
          version: __DIMAH_AGENT_USAGE_VERSION__,
        },
  );
  return main(argv);
}
