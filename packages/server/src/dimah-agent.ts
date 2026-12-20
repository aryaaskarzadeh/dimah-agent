import { createGenerate, type GenerateInput } from "./api/generate";
import { createHandler } from "./http/handler";
import { applyPlugins } from "./plugin/apply-plugins";
import type { AgentPlugin, AgentSubject, PluginApis } from "./plugin/types";
import { DEFAULT_MAX_REQUEST_BODY_SIZE } from "./http/body";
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
  /** Chat body cap in bytes. Defaults to 1 MiB. */
  maxRequestBodySize?: number;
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
} & PluginApis<Plugins>;

export type { GenerateInput };

export function dimahAgent<
  Subject extends AgentSubject,
  const Plugins extends readonly AgentPlugin<Subject>[] = [],
>(options: DimahAgentOptions<Subject, Plugins>): DimahAgent<Subject, Plugins> {
  const plugins = options.plugins ?? ([] as unknown as Plugins);
  const applied = applyPlugins(plugins);
  const maxRequestBodySize =
    options.maxRequestBodySize ?? DEFAULT_MAX_REQUEST_BODY_SIZE;
  if (!Number.isSafeInteger(maxRequestBodySize) || maxRequestBodySize <= 0) {
    throw new Error("maxRequestBodySize must be a positive integer.");
  }

  return {
    handler: createHandler({
      resolveSubject: options.resolveSubject,
      agents: options.agents,
      plugins,
      maxRequestBodySize,
    }),
    api: {
      generate: createGenerate({
        agents: options.agents,
        plugins,
      }),
    },
    $ERROR_CODES: applied.errorCodes,
    ...applied.apis,
  } as DimahAgent<Subject, Plugins>;
}
