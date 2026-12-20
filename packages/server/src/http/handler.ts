import { begin, asAgentError, type AgentDefinition } from "../turn/begin";
import { agentError, errorResponse } from "../error";
import type { AgentPlugin, AgentSubject } from "../plugin/types";
import { assertJsonContentType } from "./body";
import { agentNameFromUrl, readChatBody, userMessageId } from "./request";

export function createHandler<Subject extends AgentSubject>(options: {
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: Record<string, AgentDefinition<Subject>>;
  plugins: readonly AgentPlugin<Subject>[];
  maxRequestBodySize: number;
}): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      if (request.method !== "POST") {
        throw agentError("METHOD_NOT_ALLOWED", "Use POST.");
      }
      assertJsonContentType(request);
      const subject = await options.resolveSubject({ request });
      if (!subject) {
        throw agentError("SUBJECT_REQUIRED", "Sign in to start this turn.");
      }
      const agentName = agentNameFromUrl(request.url);
      const agent = options.agents[agentName];
      if (!agent) {
        throw agentError("AGENT_UNKNOWN", `Unknown agent: ${agentName}`);
      }
      const body = await readChatBody(request, options.maxRequestBodySize);
      if (body.trigger === "resume-stream") {
        throw agentError(
          "STREAM_NOT_RESUMABLE",
          "This turn cannot resume a stream.",
        );
      }
      const result = await begin({
        subject,
        agentName,
        agent,
        plugins: options.plugins,
        userMessageId: userMessageId(body.messages),
        trigger: body.trigger,
        request,
        messages: body.messages,
        mode: "stream",
      });
      if (result instanceof Response) return result;
      throw agentError("INTERNAL_ERROR", "The handler expected a stream.");
    } catch (error) {
      return errorResponse(asAgentError(error));
    }
  };
}
