import { USAGE_SCHEMA_VERSION, type AgentUsageClient } from "./fuma-db";

/**
 * Creates the usage schema on an empty database. Needs the Kysely adapter.
 * Postgres and SQLite both work. With Drizzle or Prisma, generate the schema
 * with `runCli` and apply it with that ORM.
 */
export async function migrate(client: AgentUsageClient): Promise<void> {
  const migrator = client.createMigrator();
  const version = await migrator.getVersion();
  if (version === USAGE_SCHEMA_VERSION) return;
  if (version !== undefined) {
    throw new Error(
      `The database is at usage schema ${version}, which this package does not upgrade. Create schema ${USAGE_SCHEMA_VERSION} on a new database.`,
    );
  }
  const migration = await migrator.migrateToLatest();
  await migration.execute();
}
