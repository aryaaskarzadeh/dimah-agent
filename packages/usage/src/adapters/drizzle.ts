import type { FumaDBAdapter } from "fumadb/adapters";
import {
  drizzleAdapter as createDrizzleAdapter,
  type DrizzleConfig as FumaDrizzleConfig,
} from "fumadb/adapters/drizzle";
import { assertProvider, type UsageProvider } from "./provider";

export type DrizzleConfig = Omit<FumaDrizzleConfig, "provider"> & {
  provider: UsageProvider;
};

interface SyncSqlite {
  exec(sql: string): void;
  inTransaction: boolean;
}

const queues = new WeakMap<SyncSqlite, Promise<void>>();

function enqueue<T>(client: SyncSqlite, run: () => Promise<T>): Promise<T> {
  const result = (queues.get(client) ?? Promise.resolve()).then(run);
  queues.set(
    client,
    result.then(
      () => undefined,
      () => undefined,
    ),
  );
  return result;
}

/** Pass a Drizzle instance with the generated usage relations. */
export function drizzleAdapter(options: DrizzleConfig): FumaDBAdapter {
  assertProvider(options.provider);
  const adapter = createDrizzleAdapter(options);
  const client = (options.db as { $client?: SyncSqlite } | undefined)?.$client;
  if (
    options.provider !== "sqlite" ||
    typeof client?.exec !== "function" ||
    typeof client.inTransaction !== "boolean"
  ) {
    return adapter;
  }

  // better-sqlite3 commits its synchronous transaction as soon as the callback
  // returns a Promise. Keep the transaction open through FumaDB's final await.
  // Serialize access across all usage clients sharing this connection.
  return {
    ...adapter,
    createORM(schema) {
      const orm = adapter.createORM.call(this, schema);
      return {
        ...orm,
        findFirst: (table, query) =>
          enqueue(client, () => orm.findFirst(table, query)),
        findMany: (table, query) =>
          enqueue(client, () => orm.findMany(table, query)),
        transaction: (run) =>
          enqueue(client, async () => {
            client.exec("BEGIN IMMEDIATE");
            try {
              const result = await run(orm);
              client.exec("COMMIT");
              return result;
            } catch (error) {
              if (client.inTransaction) client.exec("ROLLBACK");
              throw error;
            }
          }),
      };
    },
  };
}
