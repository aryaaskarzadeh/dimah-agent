import { PGlite } from "@electric-sql/pglite";
import Database from "better-sqlite3";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzleSqlite } from "drizzle-orm/better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { drizzleAdapter } from "../adapters/drizzle";
import { kyselyAdapter } from "../adapters/kysely";
import { AgentUsage, type AgentUsageClient } from "../fuma-db";
import { migrate } from "../migrate";
import { importDrizzleSchema } from "./generated-schema";
import { pgliteDialect } from "./pglite";
import {
  createPrismaSqliteDatabase,
  createUnmigratedPrismaSqliteDatabase,
} from "./prisma";

export type TestDatabase = {
  client: AgentUsageClient;
  close: () => Promise<void>;
};

export type TestDatabaseFactory = {
  name: string;
  create: () => Promise<TestDatabase>;
  createUnmigrated: () => Promise<TestDatabase>;
};

async function sqliteKysely() {
  const sqlite = new Database(":memory:");
  const db = new Kysely({ dialect: new SqliteDialect({ database: sqlite }) });
  return { sqlite, db };
}

async function pgliteKysely() {
  const pg = new PGlite();
  const db = new Kysely({ dialect: pgliteDialect(pg) });
  return { pg, db };
}

/** SQLite and PostgreSQL, through Kysely and through Drizzle. */
export const testDatabases: readonly TestDatabaseFactory[] = [
  {
    name: "kysely + better-sqlite3",
    create: async () => {
      const { db } = await sqliteKysely();
      const client = AgentUsage.client(
        kyselyAdapter({ db, provider: "sqlite" }),
      );
      await migrate(client);
      return {
        client,
        close: async () => {
          await db.destroy();
        },
      };
    },
    createUnmigrated: async () => {
      const { db } = await sqliteKysely();
      return {
        client: AgentUsage.client(kyselyAdapter({ db, provider: "sqlite" })),
        close: async () => {
          await db.destroy();
        },
      };
    },
  },
  {
    name: "kysely + pglite",
    create: async () => {
      const { pg, db } = await pgliteKysely();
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
    },
    createUnmigrated: async () => {
      const { pg, db } = await pgliteKysely();
      return {
        client: AgentUsage.client(
          kyselyAdapter({ db, provider: "postgresql" }),
        ),
        close: async () => {
          await db.destroy();
          await pg.close();
        },
      };
    },
  },
  {
    name: "drizzle + better-sqlite3",
    create: async () => {
      const { sqlite, db: kysely } = await sqliteKysely();
      await migrate(
        AgentUsage.client(kyselyAdapter({ db: kysely, provider: "sqlite" })),
      );
      const { relations } = await importDrizzleSchema("sqlite");
      const db = drizzleSqlite({ client: sqlite, relations });
      return {
        client: AgentUsage.client(drizzleAdapter({ db, provider: "sqlite" })),
        close: async () => {
          sqlite.close();
        },
      };
    },
    createUnmigrated: async () => {
      const sqlite = new Database(":memory:");
      const { relations } = await importDrizzleSchema("sqlite");
      const db = drizzleSqlite({ client: sqlite, relations });
      return {
        client: AgentUsage.client(drizzleAdapter({ db, provider: "sqlite" })),
        close: async () => {
          sqlite.close();
        },
      };
    },
  },
  {
    name: "drizzle + pglite",
    create: async () => {
      const { pg, db: kysely } = await pgliteKysely();
      await migrate(
        AgentUsage.client(
          kyselyAdapter({ db: kysely, provider: "postgresql" }),
        ),
      );
      const { relations } = await importDrizzleSchema("postgresql");
      const db = drizzlePglite({ client: pg, relations });
      return {
        client: AgentUsage.client(
          drizzleAdapter({ db, provider: "postgresql" }),
        ),
        close: async () => {
          await pg.close();
        },
      };
    },
    createUnmigrated: async () => {
      const pg = new PGlite();
      const { relations } = await importDrizzleSchema("postgresql");
      const db = drizzlePglite({ client: pg, relations });
      return {
        client: AgentUsage.client(
          drizzleAdapter({ db, provider: "postgresql" }),
        ),
        close: async () => {
          await pg.close();
        },
      };
    },
  },
  {
    name: "prisma + sqlite",
    create: createPrismaSqliteDatabase,
    createUnmigrated: createUnmigratedPrismaSqliteDatabase,
  },
];

/** Default Postgres database for a single-client test. */
export async function openUsageDatabase(): Promise<TestDatabase> {
  const factory = testDatabases.find(
    (database) => database.name === "kysely + pglite",
  );
  if (!factory) throw new Error("The Postgres test database is missing.");
  return factory.create();
}
