import type { Provider } from "fumadb";
import type { FumaDBAdapter } from "fumadb/adapters";
import { prismaAdapter as createPrismaAdapter } from "fumadb/adapters/prisma";

// Keep the optional MongoDB driver out of SQL consumers' declarations.
export interface PrismaConfig {
  provider: Provider;
  prisma: unknown;
  relationMode?: "prisma" | "foreign-keys";
  db?: unknown;
}

/** `AgentUsage.client(prismaAdapter({ prisma, provider: "postgresql" }))`. */
export const prismaAdapter: (options: PrismaConfig) => FumaDBAdapter =
  createPrismaAdapter;
