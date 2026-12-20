import { PGlite } from "@electric-sql/pglite";
import { AgentUsage, migrate } from "@dimah-agent/usage";
import { kyselyAdapter } from "@dimah-agent/usage/adapters/kysely";
import {
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
  type CompiledQuery,
  type DatabaseConnection,
  type Dialect,
} from "kysely";

/**
 * One PGlite instance is one connection. Overlapping requests wait their turn
 * so the usage ledger can reserve on Postgres the same way it does in tests.
 */
function pgliteDialect(pg: PGlite): Dialect {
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

  return {
    createAdapter: () => new PostgresAdapter(),
    createDriver: () => ({
      init: async () => {},
      acquireConnection: async () => connection,
      beginTransaction: async () => {
        unlockTx = await acquire();
        await pg.query("begin");
      },
      commitTransaction: async () => {
        try {
          await pg.query("commit");
        } finally {
          unlockTx?.();
          unlockTx = undefined;
        }
      },
      rollbackTransaction: async () => {
        try {
          await pg.query("rollback");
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

const globalForDb = globalThis as typeof globalThis & {
  usageClient?: ReturnType<typeof AgentUsage.client>;
};

export async function usageClient() {
  if (globalForDb.usageClient) return globalForDb.usageClient;
  const pg = new PGlite();
  const db = new Kysely({ dialect: pgliteDialect(pg) });
  const client = AgentUsage.client(
    kyselyAdapter({ db, provider: "postgresql" }),
  );
  await migrate(client);
  globalForDb.usageClient = client;
  return client;
}
