import type { ModelMessage } from "ai";
import {
  begin,
  type AgentDefinition,
  type GenerateOutcome,
} from "../turn/begin";
import { agentError } from "../error";
import type { AgentPlugin, AgentSubject } from "../plugin/types";

export interface GenerateInput<Subject extends AgentSubject> {
  agent: string;
  subject: Subject;
  prompt: string | ModelMessage[];
  /** Same role as the user message id. A retry with this key does not spend twice. */
  idempotencyKey: string;
}

export function createGenerate<Subject extends AgentSubject>(options: {
  agents: Record<string, AgentDefinition<Subject>>;
  plugins: readonly AgentPlugin<Subject>[];
}): (input: GenerateInput<Subject>) => Promise<GenerateOutcome> {
  return async (input) => {
    const agent = options.agents[input.agent];
    if (!agent) {
      throw agentError("AGENT_UNKNOWN", `Unknown agent: ${input.agent}`);
    }
    if (!input.subject.id) {
      throw agentError("SUBJECT_REQUIRED", "A subject id is required.");
    }
    if (!input.idempotencyKey) {
      throw agentError(
        "MESSAGE_ID_REQUIRED",
        "generate requires an idempotency key.",
      );
    }
    const result = await begin({
      subject: input.subject,
      agentName: input.agent,
      agent,
      plugins: options.plugins,
      userMessageId: input.idempotencyKey,
      trigger: "generate",
      prompt: input.prompt,
      mode: "generate",
    });
    if (result instanceof Response) {
      throw agentError("INTERNAL_ERROR", "generate expected a result.");
    }
    return result;
  };
}
