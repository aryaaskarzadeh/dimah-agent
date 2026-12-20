import { PGlite } from "@electric-sql/pglite";
import {
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
  type CompiledQuery,
  type DatabaseConnection,
  type Dialect,
} from "kysely";
import { kyselyAdapter } from "../adapters/kysely";
import { AgentUsage, type AgentUsageClient } from "../fuma-db";
import { migrate } from "../migrate";

/**
 * One PGlite instance is one connection. Overlapping transactions must wait,
 * or Postgres never sees the race the ledger is written for.
 */
export function pgliteDialect(pg: PGlite): Dialect {
  let queue = Promise.resolve();
  let unlockTx: (() => void) | undefined;

  const acquire = async () => {
    let release: () => void = () => undefined;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const previous = queue;
    queue = next;
    await previous;
    return release;
  };

  const connection: DatabaseConnection = {
    async executeQuery<R>(query: CompiledQuery) {
      const run = async () => {
        const result = await pg.query<R>(query.sql, [...query.parameters]);
        return {
          rows: result.rows,
          numAffectedRows:
            result.affectedRows === undefined
              ? undefined
              : BigInt(result.affectedRows),
        };
      };
      if (unlockTx) return run();
      const release = await acquire();
      try {
        return await run();
      } finally {
        release();
      }
    },
    streamQuery() {
      throw new Error("PGlite dialect does not stream");
    },
  };
  const run = async (sql: string) => {
    await pg.query(sql);
  };
  return {
    createAdapter: () => new PostgresAdapter(),
    createDriver: () => ({
      init: async () => {},
      acquireConnection: async () => connection,
      beginTransaction: async () => {
        unlockTx = await acquire();
        await run("begin");
      },
      commitTransaction: async () => {
        try {
          await run("commit");
        } finally {
          unlockTx?.();
          unlockTx = undefined;
        }
      },
      rollbackTransaction: async () => {
        try {
          await run("rollback");
        } finally {
          unlockTx?.();
          unlockTx = undefined;
        }
      },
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
