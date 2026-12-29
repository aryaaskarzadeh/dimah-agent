import type { KyselyConfig as FumaKyselyConfig } from "fumadb";
import type { FumaDBAdapter } from "fumadb/adapters";
import { kyselyAdapter as createKyselyAdapter } from "fumadb/adapters/kysely";
import { assertProvider, type UsageProvider } from "./provider";

export type KyselyConfig = Omit<FumaKyselyConfig, "provider"> & {
  provider: UsageProvider;
};

/** `AgentUsage.client(kyselyAdapter({ db, provider: "postgresql" }))`. */
export function kyselyAdapter(options: KyselyConfig): FumaDBAdapter {
  assertProvider(options.provider);
  return createKyselyAdapter(options);
}
