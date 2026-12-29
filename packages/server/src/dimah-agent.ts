import { createGenerate, type GenerateInput } from "./api/generate";
import { createAgentRouter } from "./http/router";
import { publicRoutes, type AgentRoute } from "./http/routes";
import { applyPlugins } from "./plugin/apply-plugins";
import type { AgentPlugin, AgentSubject, PluginApis } from "./plugin/types";
import { DEFAULT_MAX_REQUEST_BODY_SIZE } from "./http/body";
import type { ErrorHandler } from "./turn/attempt";
import type { AgentDefinition, GenerateOutcome } from "./turn/begin";

export interface DimahAgentOptions<
  Subject extends AgentSubject,
  Plugins extends readonly AgentPlugin<Subject>[],
> {
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: Record<string, AgentDefinition<Subject>>;
  plugins?: Plugins;
  /** Server-side only. Reporting failures cannot block a turn. */
  onError?: ErrorHandler<Subject>;
  /** Chat body cap in bytes. Defaults to 1 MiB. */
  maxRequestBodySize?: number;
  /** Path the handler is mounted on. Defaults to `/api/agent`. */
  basePath?: string;
}

export type DimahAgent<
  Subject extends AgentSubject,
  Plugins extends readonly AgentPlugin<Subject>[],
> = {
  handler: (request: Request) => Promise<Response>;
  api: {
    generate: (input: GenerateInput<Subject>) => Promise<GenerateOutcome>;
  };
  $ERROR_CODES: Record<string, number>;
  /** Routes the handler serves, including `basePath`. */
  routes: readonly AgentRoute[];
} & PluginApis<Plugins>;

export type { GenerateInput };

export function dimahAgent<
  Subject extends AgentSubject,
  const Plugins extends readonly AgentPlugin<Subject>[] = [],
>(options: DimahAgentOptions<Subject, Plugins>): DimahAgent<Subject, Plugins> {
  const plugins = [...(options.plugins ?? [])];
  const applied = applyPlugins(plugins);
  const agents = new Map(Object.entries(options.agents));
  for (const [name, agent] of agents) {
    for (const key of ["maxSteps", "maxOutputTokens", "timeoutMs"] as const) {
      const value = agent[key];
      if (
        value !== undefined &&
        (!Number.isSafeInteger(value) ||
          value < 1 ||
          (key === "timeoutMs" && value > 2_147_483_647))
      ) {
        throw new RangeError(
          `${key} for "${name}" must be a positive integer${key === "timeoutMs" ? " up to 2147483647" : ""}.`,
        );
      }
    }
  }
  const maxRequestBodySize =
    options.maxRequestBodySize ?? DEFAULT_MAX_REQUEST_BODY_SIZE;
  if (!Number.isSafeInteger(maxRequestBodySize) || maxRequestBodySize <= 0) {
    throw new Error("maxRequestBodySize must be a positive integer.");
  }
  const basePath = normalizeBasePath(options.basePath ?? "/api/agent");

  return {
    handler: createAgentRouter({
      basePath,
      onError: options.onError,
      resolveSubject: options.resolveSubject,
      agents,
      plugins,
      pluginEndpoints: applied.endpoints,
      maxRequestBodySize,
    }),
    routes: publicRoutes(basePath, applied.routes),
    api: {
      generate: createGenerate({ agents, plugins, onError: options.onError }),
    },
    $ERROR_CODES: applied.errorCodes,
    ...applied.apis,
  } as DimahAgent<Subject, Plugins>;
}

function normalizeBasePath(basePath: string): string {
  let end = basePath.length;
  while (end > 0 && basePath[end - 1] === "/") end--;
  const path = basePath.slice(0, end);
  if (
    !path.startsWith("/") ||
    path.includes("//") ||
    /[?#\\]/.test(path) ||
    new URL(path, "https://agent.local").pathname !== path
  ) {
    throw new Error('basePath must start with "/" and name a path.');
  }
  return path;
}
