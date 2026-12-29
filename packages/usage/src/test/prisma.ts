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
import type { UsageProvider } from "../adapters/provider";
import { AgentUsage, type AgentUsageClient } from "../fuma-db";

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);

/** Git-ignored; Prisma writes the generated client here. */
const GENERATED_DIR = join(import.meta.dirname, "../../.vitest/generated");
// eslint-disable-next-line turbo/no-undeclared-env-vars -- Vitest assigns the worker id after Turbo starts the test.
const worker = process.env.VITEST_POOL_ID ?? "local";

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

function prismaSchema(provider: UsageProvider): string {
  const models = AgentUsage.client(
    prismaAdapter({ prisma: undefined, provider }),
  ).generateSchema("latest").code;
  return `generator client {
  provider = "prisma-client"
  output   = "./client"
}

datasource db {
  provider = "${provider}"
}

${models}
`;
}

async function runPrisma(
  cwd: string,
  url: string,
  args: string[],
): Promise<string> {
  const { stdout } = await execFileAsync(
    process.execPath,
    [prismaCli(), ...args],
    {
      cwd,
      env: { ...process.env, DATABASE_URL: url },
    },
  );
  return stdout;
}

/** Generate a client and DDL without opening a database connection. */
export async function preparePrisma(
  provider: UsageProvider,
): Promise<{ prisma: PrismaModule; sql: string }> {
  const dir = join(GENERATED_DIR, "prisma", provider, worker);
  const schema = join(dir, "schema.prisma");
  const url =
    provider === "sqlite" ? "file:./usage.db" : "postgresql://localhost/unused";
  mkdirSync(dir, { recursive: true });
  writeFileSync(schema, prismaSchema(provider));
  writeFileSync(
    join(dir, "prisma.config.ts"),
    `import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "./schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./usage.db",
  },
});
`,
  );
  await runPrisma(dir, url, ["generate", "--schema", schema]);
  const diff = await runPrisma(dir, url, [
    "migrate",
    "diff",
    "--from-empty",
    "--to-schema",
    schema,
    "--script",
  ]);
  const sqlStart = diff.indexOf("--");
  if (sqlStart === -1) {
    throw new Error(`Prisma did not write ${provider} DDL.`);
  }
  const sql = diff.slice(sqlStart);
  const clientEntry = ["client.ts", "client.js", "index.js"]
    .map((name) => join(dir, "client", name))
    .find((file) => existsSync(file));
  if (!clientEntry) {
    throw new Error("Prisma did not write the generated client.");
  }
  return {
    prisma: (await import(pathToFileURL(clientEntry).href)) as PrismaModule,
    sql,
  };
}

async function openSqlite(migrated: boolean): Promise<{
  client: AgentUsageClient;
  close: () => Promise<void>;
}> {
  prepared ??= preparePrisma("sqlite");
  const { prisma: prismaModule, sql } = await prepared;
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
