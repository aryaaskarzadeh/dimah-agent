import { SERVER_ERROR_STATUS } from "../error";
import type { AgentPlugin, AgentSubject } from "./types";

const RESERVED_PLUGIN_IDS = new Set([
  "handler",
  "api",
  "routes",
  "$ERROR_CODES",
]);

export interface AppliedPlugins {
  errorCodes: Record<string, number>;
  apis: Record<string, object>;
}

/** Merge plugin ids, methods, and error codes once, when the instance is created. */
export function applyPlugins<Subject extends AgentSubject>(
  plugins: readonly AgentPlugin<Subject>[],
): AppliedPlugins {
  const errorCodes: Record<string, number> = { ...SERVER_ERROR_STATUS };
  const apis: Record<string, object> = {};

  for (const plugin of plugins) {
    if (apis[plugin.id] || RESERVED_PLUGIN_IDS.has(plugin.id)) {
      throw new Error(`Plugin id is reserved or duplicated: ${plugin.id}`);
    }
    apis[plugin.id] = plugin.api ?? {};
    for (const [code, status] of Object.entries(plugin.errorCodes ?? {})) {
      if (code in errorCodes) {
        throw new Error(`Duplicate error code: ${code}`);
      }
      errorCodes[code] = status;
    }
  }

  return { errorCodes, apis };
}
