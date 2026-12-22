import Database from "better-sqlite3";

const globalForDb = globalThis as typeof globalThis & {
  sqlite?: Database.Database;
};

/** One in-process SQLite connection for Better Auth and the usage tables. */
export function sqlite() {
  globalForDb.sqlite ??= new Database(":memory:");
  return globalForDb.sqlite;
}
