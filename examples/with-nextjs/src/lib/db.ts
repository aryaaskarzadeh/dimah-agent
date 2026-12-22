import { AgentUsage, migrate } from "@dimah-agent/usage";
import { drizzleAdapter } from "@dimah-agent/usage/adapters/drizzle";
import { kyselyAdapter } from "@dimah-agent/usage/adapters/kysely";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { relations } from "../../db/usage";
import { sqlite } from "./sqlite";

const globalForDb = globalThis as typeof globalThis & {
  usageClient?: ReturnType<typeof AgentUsage.client>;
};

export async function usageClient() {
  if (globalForDb.usageClient) return globalForDb.usageClient;
  const database = sqlite();
  const kysely = new Kysely({
    dialect: new SqliteDialect({ database }),
  });
  await migrate(
    AgentUsage.client(kyselyAdapter({ db: kysely, provider: "sqlite" })),
  );
  const db = drizzle({ client: database, relations });
  const client = AgentUsage.client(drizzleAdapter({ db, provider: "sqlite" }));
  globalForDb.usageClient = client;
  return client;
}
