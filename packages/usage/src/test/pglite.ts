import { PGlite } from "@electric-sql/pglite";
import {
  CompiledQuery,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
  type DatabaseConnection,
  type Dialect,
} from "kysely";
import { kyselyAdapter } from "../adapters/kysely";
import { AgentUsage, type AgentUsageClient } from "../fuma-db";
import { migrate } from "../migrate";

function pgliteDialect(pg: PGlite): Dialect {
  const connection: DatabaseConnection = {
    async executeQuery<R>(query: CompiledQuery) {
      const result = await pg.query<R>(query.sql, [...query.parameters]);
      return {
        rows: result.rows,
        numAffectedRows:
          result.affectedRows === undefined
            ? undefined
            : BigInt(result.affectedRows),
      };
    },
    streamQuery() {
      throw new Error("PGlite dialect does not stream");
    },
  };
  const run = async (sql: string) => {
    await connection.executeQuery(CompiledQuery.raw(sql));
  };
  return {
    createAdapter: () => new PostgresAdapter(),
    createDriver: () => ({
      init: async () => {},
      acquireConnection: async () => connection,
      beginTransaction: () => run("begin"),
      commitTransaction: () => run("commit"),
      rollbackTransaction: () => run("rollback"),
      releaseConnection: async () => {},
      destroy: async () => {},
    }),
    createIntrospector: (db) => new PostgresIntrospector(db),
    createQueryCompiler: () => new PostgresQueryCompiler(),
  };
}

export async function openUsageDatabase(): Promise<{
  client: AgentUsageClient;
  close: () => Promise<void>;
}> {
  const pg = new PGlite();
  const db = new Kysely({ dialect: pgliteDialect(pg) });
  const client = AgentUsage.client(
    kyselyAdapter({ db, provider: "postgresql" }),
  );
  await migrate(client);
  return {
    client,
    close: async () => {
      await db.destroy();
      await pg.close();
    },
  };
}
