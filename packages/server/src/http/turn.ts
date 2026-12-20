import { begin, type AgentDefinition } from "../turn/begin";
import { agentError } from "../error";
import type { AgentPlugin, AgentSubject } from "../plugin/types";
import { assertJsonContentType } from "./body";
import { readChatBody, userMessageId } from "./request";

export async function runTurn<Subject extends AgentSubject>(options: {
  request: Request;
  agentName: string;
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: Record<string, AgentDefinition<Subject>>;
  plugins: readonly AgentPlugin<Subject>[];
  maxRequestBodySize: number;
}): Promise<Response> {
  assertJsonContentType(options.request);
  const subject = await options.resolveSubject({ request: options.request });
  if (!subject) {
    throw agentError("SUBJECT_REQUIRED", "Sign in to start this turn.");
  }
  const agentName = decodeURIComponent(options.agentName);
  const agent = options.agents[agentName];
  if (!agent) {
    throw agentError("AGENT_UNKNOWN", `Unknown agent: ${agentName}`);
  }
  // The router already capped the body. Read the capped text here.
  const body = await readChatBody(options.request, options.maxRequestBodySize);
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
    request: options.request,
    messages: body.messages,
    mode: "stream",
  });
  if (result instanceof Response) return result;
  throw agentError("INTERNAL_ERROR", "The handler expected a stream.");
}
