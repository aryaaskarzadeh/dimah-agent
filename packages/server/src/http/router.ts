import { createEndpoint, createRouter, type Endpoint } from "better-call";
import { asAgentError, type AgentDefinition } from "../turn/begin";
import { agentError, errorResponse } from "../error";
import type { AgentPlugin, AgentSubject } from "../plugin/types";
import { readCappedBody } from "./body";
import { AGENT_ROUTES } from "./routes";
import { runTurn } from "./turn";

export function createAgentRouter<Subject extends AgentSubject>(options: {
  basePath: string;
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: Record<string, AgentDefinition<Subject>>;
  plugins: readonly AgentPlugin<Subject>[];
  pluginEndpoints: Record<string, Endpoint>;
  maxRequestBodySize: number;
}): (request: Request) => Promise<Response> {
  const turn = createEndpoint(
    AGENT_ROUTES.turn.path,
    {
      method: AGENT_ROUTES.turn.method,
      disableBody: true,
    },
    async (ctx) => {
      const agentName = ctx.params.agent;
      if (!agentName) {
        throw agentError("AGENT_UNKNOWN", "The URL has no agent name.");
      }
      if (!ctx.request) {
        throw agentError("INTERNAL_ERROR", "The route has no request.");
      }
      return runTurn({
        request: ctx.request,
        agentName,
        resolveSubject: options.resolveSubject,
        agents: options.agents,
        plugins: options.plugins,
        maxRequestBodySize: options.maxRequestBodySize,
      });
    },
  );

  const router = createRouter(
    { turn, ...options.pluginEndpoints },
    {
      basePath: options.basePath,
      allowedMediaTypes: ["application/json"],
      openapi: { disabled: true },
      routerContext: {
        resolveSubject: options.resolveSubject,
      },
      onRequest: async (request) => {
        if (request.method === "GET" || request.method === "DELETE") {
          return request;
        }
        const text = await readCappedBody(request, options.maxRequestBodySize);
        return new Request(request.url, {
          method: request.method,
          headers: request.headers,
          body: text,
          signal: request.signal,
        });
      },
      onError: (error) => errorResponse(asAgentError(error)),
    },
  );

  return async (request) => {
    const response = await router.handler(request);
    if (response.status === 404 && response.body === null) {
      return errorResponse(
        agentError("ROUTE_NOT_FOUND", "No route matches this request."),
      );
    }
    return response;
  };
}
