/**
 * The FumaDB Drizzle adapter. Pass a Drizzle instance whose relations include
 * the tables `runCli` → `generate` writes:
 * `AgentUsage.client(drizzleAdapter({ db, provider: "postgresql" }))`.
 * SQLite uses `provider: "sqlite"`.
 */
export { drizzleAdapter, type DrizzleConfig } from "fumadb/adapters/drizzle";
