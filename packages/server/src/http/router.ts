import { createEndpoint, createRouter } from "better-call";
import { asAgentError, type AgentDefinition } from "../turn/begin";
import { agentError, errorResponse } from "../error";
import type { AgentPlugin, AgentSubject } from "../plugin/types";
import { AGENT_ROUTES } from "./routes";
import { runTurn } from "./turn";

export function createAgentRouter<Subject extends AgentSubject>(options: {
  basePath: string;
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: Record<string, AgentDefinition<Subject>>;
  plugins: readonly AgentPlugin<Subject>[];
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
    { turn },
    {
      basePath: options.basePath,
      openapi: { disabled: true },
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
