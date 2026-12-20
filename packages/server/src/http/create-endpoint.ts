import {
  createEndpoint,
  type Endpoint,
  type StandardSchemaV1,
} from "better-call";
import { agentError } from "../error";
import type { AgentSubject, PluginEndpointContext } from "../plugin/types";

export type AgentEndpointMethod = "GET" | "POST";

export interface AgentEndpointOptions {
  method: AgentEndpointMethod;
  query?: StandardSchemaV1;
  body?: StandardSchemaV1;
}

export interface AgentEndpointContext {
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<AgentSubject | null> | AgentSubject | null;
}

/**
 * Creates a plugin endpoint. The path is rewritten to `/{pluginId}{path}`
 * when the plugin is applied, and must already sit under that prefix.
 *
 * `GET` reads the query. `POST` reads a JSON body.
 * The subject is resolved before the handler runs.
 */
export function createAgentEndpoint<
  Path extends string,
  Options extends AgentEndpointOptions,
  Result,
>(
  path: Path,
  options: Options,
  handler: (
    ctx: PluginEndpointContext & {
      query: Options extends { query: StandardSchemaV1 } ? unknown : unknown;
    },
  ) => Promise<Result> | Result,
): Endpoint {
  if (!path.startsWith("/") || path.includes("//") || path.includes("..")) {
    throw new Error(`Endpoint path must be a single path: ${path}`);
  }

  const endpointOptions =
    options.method === "GET"
      ? {
          method: "GET" as const,
          query: options.query,
          metadata: { agentEndpoint: true },
        }
      : {
          method: "POST" as const,
          query: options.query,
          body: options.body,
          metadata: { agentEndpoint: true },
        };

  return createEndpoint(path, endpointOptions, async (ctx) => {
    const request = ctx.request;
    if (!request) {
      throw agentError("INTERNAL_ERROR", "The route has no request.");
    }
    const runtime = ctx.context as AgentEndpointContext;
    const subject = await runtime.resolveSubject({ request });
    if (!subject) {
      throw agentError("SUBJECT_REQUIRED", "Sign in to call this endpoint.");
    }
    return handler({
      request,
      subject,
      query: (ctx.query ?? {}) as Record<string, unknown>,
      body: ctx.body,
      params: (ctx.params ?? {}) as Record<string, string>,
    });
  });
}
