import type { ModelMessage } from "ai";
import {
  asAgentError,
  begin,
  type AgentDefinition,
  type GenerateOutcome,
} from "./begin";
import { SERVER_ERROR_STATUS, agentError, errorResponse } from "./error";
import type { AgentPlugin, AgentSubject, PluginApis } from "./plugin";
import { agentNameFromUrl, readChatBody, userMessageId } from "./request";

export interface DimahAgentOptions<
  Subject extends AgentSubject,
  Plugins extends readonly AgentPlugin<Subject>[],
> {
  resolveSubject: (ctx: {
    request: Request;
  }) => Promise<Subject | null> | Subject | null;
  agents: Record<string, AgentDefinition<Subject>>;
  plugins?: Plugins;
}

export interface GenerateInput<Subject extends AgentSubject> {
  agent: string;
  subject: Subject;
  prompt: string | ModelMessage[];
  /** Same role as the user message id. A retry with this key does not spend twice. */
  idempotencyKey: string;
}

export type DimahAgent<
  Subject extends AgentSubject,
  Plugins extends readonly AgentPlugin<Subject>[],
> = {
  handler: (request: Request) => Promise<Response>;
  api: {
    generate: (input: GenerateInput<Subject>) => Promise<GenerateOutcome>;
    budget?: never;
  };
  $ERROR_CODES: Record<string, number>;
} & PluginApis<Plugins>;

export function dimahAgent<
  Subject extends AgentSubject,
  const Plugins extends readonly AgentPlugin<Subject>[] = [],
>(options: DimahAgentOptions<Subject, Plugins>): DimahAgent<Subject, Plugins> {
  const plugins = options.plugins ?? ([] as unknown as Plugins);
  const errorCodes: Record<string, number> = { ...SERVER_ERROR_STATUS };
  const pluginApis: Record<string, object> = {};

  for (const plugin of plugins) {
    if (pluginApis[plugin.id] || plugin.id in errorCodes) {
      throw new Error(`Duplicate plugin id: ${plugin.id}`);
    }
    if (plugin.id === "handler" || plugin.id === "api") {
      throw new Error(`Plugin id is reserved: ${plugin.id}`);
    }
    pluginApis[plugin.id] = plugin.api ?? {};
    for (const [code, status] of Object.entries(plugin.errorCodes ?? {})) {
      if (code in errorCodes) {
        throw new Error(`Duplicate error code: ${code}`);
      }
      errorCodes[code] = status;
    }
  }

  const handler = async (request: Request): Promise<Response> => {
    try {
      if (request.method !== "POST") {
        throw agentError("METHOD_NOT_ALLOWED", "Use POST.");
      }
      const subject = await options.resolveSubject({ request });
      if (!subject) {
        throw agentError("SUBJECT_REQUIRED", "Sign in to start this turn.");
      }
      const agentName = agentNameFromUrl(request.url);
      const agent = options.agents[agentName];
      if (!agent) {
        throw agentError("AGENT_UNKNOWN", `Unknown agent: ${agentName}`);
      }
      const body = await readChatBody(request);
      if (body.trigger === "resume-stream") {
        throw agentError(
          "STREAM_NOT_RESUMABLE",
          "This turn cannot resume a stream.",
        );
      }
      const messageId = userMessageId(body.messages);
      const result = await begin({
        subject,
        agentName,
        agent,
        plugins,
        userMessageId: messageId,
        trigger: body.trigger,
        request,
        messages: body.messages as never,
        mode: "stream",
      });
      if (result instanceof Response) return result;
      throw agentError("INTERNAL_ERROR", "The handler expected a stream.");
    } catch (error) {
      return errorResponse(asAgentError(error));
    }
  };

  const generate = async (
    input: GenerateInput<Subject>,
  ): Promise<GenerateOutcome> => {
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
      plugins,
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

  return {
    handler,
    api: { generate },
    $ERROR_CODES: errorCodes,
    ...pluginApis,
  } as DimahAgent<Subject, Plugins>;
}
