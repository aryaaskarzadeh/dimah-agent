import {
  APIError,
  createEndpoint,
  createRouter,
  type Endpoint,
} from "better-call";
import { reportError, type ErrorHandler } from "../turn/attempt";
import type { AgentDefinition } from "../turn/begin";
import { agentError, errorResponse, isAgentError } from "../error";
import type { AgentPlugin, AgentSubject } from "../plugin/types";
import { assertJsonContentType, readCappedBody } from "./body";
import { AGENT_ROUTES } from "./routes";
import { runTurn } from "./turn";

export function createAgentRouter<Subject extends AgentSubject>(options: {
  basePath: string;
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: ReadonlyMap<string, AgentDefinition<Subject>>;
  plugins: readonly AgentPlugin<Subject>[];
  pluginEndpoints: Record<string, Endpoint>;
  maxRequestBodySize: number;
  onError?: ErrorHandler<Subject>;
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
        onError: options.onError,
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
        if (request.method !== "POST") return request;
        assertJsonContentType(request);
        const body = await readCappedBody(request, options.maxRequestBodySize);
        return new Request(request, { body });
      },
      onError(error) {
        if (!isAgentError(error) || !error.attemptId) {
          reportError(options.onError, { error, phase: "request" });
        }
        if (isAgentError(error)) return errorResponse(error);
        if (error instanceof APIError && error.statusCode === 400) {
          return errorResponse(
            agentError("INVALID_BODY", "The request body or query is invalid."),
          );
        }
        return errorResponse(
          agentError("INTERNAL_ERROR", "The request failed."),
        );
      },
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
