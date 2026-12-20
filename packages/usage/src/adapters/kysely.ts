/**
 * `AgentUsage.client(kyselyAdapter({ db, provider: "postgresql" }))`.
 * SQLite uses `provider: "sqlite"`.
 */
export { kyselyAdapter } from "fumadb/adapters/kysely";
export type { KyselyConfig } from "fumadb";
