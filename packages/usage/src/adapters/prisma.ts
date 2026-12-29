import type { FumaDBAdapter } from "fumadb/adapters";
import { prismaAdapter as createPrismaAdapter } from "fumadb/adapters/prisma";
import { assertProvider, type UsageProvider } from "./provider";

// Keep the optional MongoDB driver out of SQL consumers' declarations.
export interface PrismaConfig {
  provider: UsageProvider;
  prisma: unknown;
  relationMode?: "prisma" | "foreign-keys";
}

/** `AgentUsage.client(prismaAdapter({ prisma, provider: "postgresql" }))`. */
export function prismaAdapter(options: PrismaConfig): FumaDBAdapter {
  assertProvider(options.provider);
  return createPrismaAdapter(options);
}
