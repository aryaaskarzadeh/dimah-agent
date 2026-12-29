import { begin, type AgentDefinition } from "../turn/begin";
import { Attempt, type ErrorHandler } from "../turn/attempt";
import { agentError } from "../error";
import type { AgentPlugin, AgentSubject } from "../plugin/types";
import { readChatBody, userMessageId } from "./request";

export async function runTurn<Subject extends AgentSubject>(options: {
  request: Request;
  agentName: string;
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: ReadonlyMap<string, AgentDefinition<Subject>>;
  plugins: readonly AgentPlugin<Subject>[];
  onError?: ErrorHandler<Subject>;
}): Promise<Response> {
  const attempt = new Attempt(options.agentName, options.onError);
  attempt.signal = options.request.signal;
  return attempt.run(async () => {
    attempt.phase = "resolveSubject";
    const subject = await options.resolveSubject({ request: options.request });
    if (!subject?.id) {
      throw agentError("SUBJECT_REQUIRED", "Sign in to start this turn.");
    }
    attempt.subject = subject;
    attempt.phase = "request";
    let agentName: string;
    try {
      agentName = decodeURIComponent(options.agentName);
    } catch {
      throw agentError("AGENT_UNKNOWN", "The agent name is invalid.");
    }
    attempt.agent = agentName;
    const agent = options.agents.get(agentName);
    if (!agent) {
      throw agentError("AGENT_UNKNOWN", `Unknown agent: ${agentName}`);
    }
    const body = await readChatBody(options.request);
    if (body.trigger === "resume-stream") {
      throw agentError(
        "STREAM_NOT_RESUMABLE",
        "This turn cannot resume a stream.",
      );
    }
    return begin({
      attempt,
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
  });
}
