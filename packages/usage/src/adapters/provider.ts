export type UsageProvider = "postgresql" | "sqlite";

export function assertProvider(provider: UsageProvider): void {
  if (provider !== "postgresql" && provider !== "sqlite") {
    throw new TypeError("Usage requires PostgreSQL or SQLite.");
  }
}
