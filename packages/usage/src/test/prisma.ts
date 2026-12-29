import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import Database from "better-sqlite3";
import { prismaAdapter } from "../adapters/prisma";
import { AgentUsage, type AgentUsageClient } from "../fuma-db";

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);

/** Git-ignored; Prisma writes the generated client here. */
const GENERATED_DIR = join(import.meta.dirname, "../../.vitest/generated");
// eslint-disable-next-line turbo/no-undeclared-env-vars -- Vitest assigns the worker id after Turbo starts the test.
const worker = process.env.VITEST_POOL_ID ?? "local";
const SCHEMA_DIR = join(GENERATED_DIR, "prisma", worker);
const SCHEMA_PATH = join(SCHEMA_DIR, "schema.prisma");
const CLIENT_DIR = join(SCHEMA_DIR, "client");

type PrismaClientLike = {
  $disconnect: () => Promise<void>;
};

type PrismaModule = {
  PrismaClient: new (options: { adapter: unknown }) => PrismaClientLike;
};

type SqliteAdapterModule = {
  PrismaBetterSqlite3: new (options: { url: string }) => unknown;
};

let prepared: Promise<{ prisma: PrismaModule; sql: string }> | undefined;

function prismaCli(): string {
  return require.resolve("prisma/build/index.js");
}

function fileUrl(file: string): string {
  return `file:${file.replaceAll("\\", "/")}`;
}

function prismaSchema(): string {
  const models = AgentUsage.client(
    prismaAdapter({ prisma: undefined, provider: "sqlite" }),
  ).generateSchema("latest").code;
  return `generator client {
  provider = "prisma-client"
  output   = "./client"
}

datasource db {
  provider = "sqlite"
}

${models}
`;
}

async function runPrisma(args: string[]): Promise<string> {
  const { stdout } = await execFileAsync(
    process.execPath,
    [prismaCli(), ...args],
    {
      cwd: SCHEMA_DIR,
      env: { ...process.env, DATABASE_URL: "file:./usage.db" },
    },
  );
  return stdout;
}

/** Generate the Prisma client and the SQLite DDL once per process. */
function preparePrisma(): Promise<{ prisma: PrismaModule; sql: string }> {
  prepared ??= (async () => {
    mkdirSync(SCHEMA_DIR, { recursive: true });
    writeFileSync(SCHEMA_PATH, prismaSchema());
    writeFileSync(
      join(SCHEMA_DIR, "prisma.config.ts"),
      `import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "./schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./usage.db",
  },
});
`,
    );
    await runPrisma(["generate", "--schema", SCHEMA_PATH]);
    const diff = await runPrisma([
      "migrate",
      "diff",
      "--from-empty",
      "--to-schema",
      SCHEMA_PATH,
      "--script",
    ]);
    const sqlStart = diff.indexOf("--");
    if (sqlStart === -1) {
      throw new Error("Prisma did not write SQLite DDL.");
    }
    const sql = diff.slice(sqlStart);
    const clientEntry = ["client.ts", "client.js", "index.js"]
      .map((name) => join(CLIENT_DIR, name))
      .find((file) => existsSync(file));
    if (!clientEntry) {
      throw new Error("Prisma did not write the generated client.");
    }
    return {
      prisma: (await import(pathToFileURL(clientEntry).href)) as PrismaModule,
      sql,
    };
  })();
  return prepared;
}

async function openSqlite(migrated: boolean): Promise<{
  client: AgentUsageClient;
  close: () => Promise<void>;
}> {
  const { prisma: prismaModule, sql } = await preparePrisma();
  const { PrismaBetterSqlite3 } =
    (await import("@prisma/adapter-better-sqlite3")) as SqliteAdapterModule;
  const file = join(tmpdir(), `dimah-agent-usage-${randomUUID()}.db`);
  if (migrated) {
    const sqlite = new Database(file);
    sqlite.exec(sql);
    sqlite.close();
  }
  const adapter = new PrismaBetterSqlite3({ url: fileUrl(file) });
  const prisma = new prismaModule.PrismaClient({ adapter });
  return {
    client: AgentUsage.client(prismaAdapter({ prisma, provider: "sqlite" })),
    close: async () => {
      await prisma.$disconnect();
      rmSync(file, { force: true });
      rmSync(`${file}-journal`, { force: true });
    },
  };
}

export function createPrismaSqliteDatabase() {
  return openSqlite(true);
}

export function createUnmigratedPrismaSqliteDatabase() {
  return openSqlite(false);
}
