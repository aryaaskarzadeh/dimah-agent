import { fumadb, type FumaDBFactory, type InferFumaDB } from "fumadb";
import { usageSchema } from "./schema/schema";

/**
 * FumaDB library for the usage tables. The app builds a client with an adapter
 * from `@dimah-agent/usage/adapters/*` and does not install `fumadb`.
 */
export const AgentUsage: FumaDBFactory<[typeof usageSchema]> = fumadb({
  namespace: "dimah_agent_usage",
  schemas: [usageSchema],
});

export type AgentUsageClient = InferFumaDB<typeof AgentUsage>;

export const USAGE_SCHEMA_VERSION = usageSchema.version;
