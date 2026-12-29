import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  generateText,
  isStepCount,
  streamText,
  toUIMessageStream,
  type LanguageModel,
  type LanguageModelUsage,
  type ModelMessage,
  type PrepareStepFunction,
  type ToolSet,
  type UIMessage,
} from "ai";
import type {
  AgentPlugin,
  AgentSubject,
  TurnContext,
  TurnTrigger,
} from "../plugin/types";
import { finishHooks } from "./hooks";
import { filterTools, wrapPrepareStep } from "./tools";

export interface AgentDefinition<Subject extends AgentSubject = AgentSubject> {
  model: LanguageModel;
  instructions?: string;
  /** Tool-loop ceiling. Defaults to 8. The AI SDK default stops after one step. */
  maxSteps?: number;
  connect?: (ctx: {
    subject: Subject;
    agent: string;
    request?: Request;
  }) => Promise<AgentConnection> | AgentConnection;
  policy?: (ctx: {
    subject: Subject;
    agent: string;
  }) => Promise<AgentPolicy> | AgentPolicy;
  prepareStep?: PrepareStepFunction<ToolSet>;
}

export interface AgentConnection {
  tools: ToolSet;
  close?: () => Promise<void> | void;
}

export interface AgentPolicy {
  tools: readonly string[];
}

interface BeginInput<Subject extends AgentSubject> {
  subject: Subject;
  agentName: string;
  agent: AgentDefinition<Subject>;
  plugins: readonly AgentPlugin<Subject>[];
  userMessageId: string;
}

interface StreamInput {
  mode: "stream";
  request: Request;
  messages: UIMessage[];
  trigger: Exclude<TurnTrigger, "generate">;
}

interface GenerateInput {
  mode: "generate";
  request?: never;
  prompt: string | ModelMessage[];
  trigger: "generate";
}

export interface GenerateOutcome {
  text: string;
  usage: LanguageModelUsage;
}

export function begin<Subject extends AgentSubject>(
  input: BeginInput<Subject> & StreamInput,
): Promise<Response>;
export function begin<Subject extends AgentSubject>(
  input: BeginInput<Subject> & GenerateInput,
): Promise<GenerateOutcome>;
export async function begin<Subject extends AgentSubject>(
  input: BeginInput<Subject> & (StreamInput | GenerateInput),
): Promise<Response | GenerateOutcome> {
  const ctx: TurnContext<Subject> = {
    attemptId: crypto.randomUUID(),
    subject: input.subject,
    agent: input.agentName,
    userMessageId: input.userMessageId,
    trigger: input.trigger,
    request: input.request,
  };

  const admitted: AgentPlugin<Subject>[] = [];
  let started = false;
  let connection: AgentConnection | undefined;

  let finished = false;
  const finish = async (usage?: LanguageModelUsage | null) => {
    if (finished) return;
    finished = true;
    try {
      await finishHooks(
        admitted,
        ctx,
        usage ?? (started ? "abandon" : "release"),
      );
    } finally {
      try {
        await connection?.close?.();
      } catch {
        // Closing MCP must not hide the turn result.
      }
    }
  };

  try {
    input.request?.signal.throwIfAborted();
    for (const plugin of input.plugins) {
      await plugin.hooks?.admit?.(ctx);
      admitted.push(plugin);
    }

    connection = input.agent.connect
      ? await input.agent.connect({
          subject: input.subject,
          agent: input.agentName,
          request: input.request,
        })
      : { tools: {} };

    const policy = input.agent.policy
      ? await input.agent.policy({
          subject: input.subject,
          agent: input.agentName,
        })
      : { tools: [] };
    const tools = filterTools(connection.tools, policy.tools);
    const allow = Object.keys(tools);
    const prepareStep = wrapPrepareStep(allow, input.agent.prepareStep);
    const stopWhen = isStepCount(input.agent.maxSteps ?? 8);

    const prompt =
      input.mode === "stream"
        ? { messages: await convertToModelMessages(input.messages) }
        : { prompt: input.prompt };
    const settings = {
      ...prompt,
      model: input.agent.model,
      instructions: input.agent.instructions,
      tools,
      activeTools: allow,
      prepareStep,
      stopWhen,
    };
    input.request?.signal.throwIfAborted();
    for (const plugin of admitted) await plugin.hooks?.beforeProvider?.(ctx);
    input.request?.signal.throwIfAborted();
    started = true;

    if (input.mode === "generate") {
      const result = await generateText(settings);
      await finish(result.usage);
      return { text: result.text, usage: result.usage };
    }

    const result = streamText({
      ...settings,
      abortSignal: input.request.signal,
      onEnd: (event) =>
        finish(
          event.finishReason === "error"
            ? usageFromSteps(event.steps)
            : event.usage,
        ),
      onAbort: (event) => finish(usageFromSteps(event.steps)),
      onError: () => {
        // An error part can precede a final usage event. Wait for the stream.
      },
    });

    const response = createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    });
    // Keep consuming if the HTTP reader disconnects. An empty or failed
    // stream can close without either onEnd or onAbort.
    void Promise.resolve(result.consumeStream())
      .finally(() => finish())
      .catch(() => undefined);
    return response;
  } catch (error) {
    await finish();
    throw error;
  }
}

function usageFromSteps(
  steps: readonly { usage: LanguageModelUsage }[],
): LanguageModelUsage | null {
  // A missing count and an explicit zero have different billing semantics.
  function sum(read: (usage: LanguageModelUsage) => number | undefined) {
    let total: number | undefined;
    for (const step of steps) {
      const count = read(step.usage);
      if (count !== undefined) total = (total ?? 0) + count;
    }
    return total;
  }

  const inputTokens = sum((usage) => usage.inputTokens);
  const outputTokens = sum((usage) => usage.outputTokens);
  if (inputTokens === undefined && outputTokens === undefined) return null;
  if (steps.length === 1) return steps[0]?.usage ?? null;
  return {
    inputTokens,
    outputTokens,
    totalTokens: (inputTokens ?? 0) + (outputTokens ?? 0),
    inputTokenDetails: {
      noCacheTokens: sum((usage) => usage.inputTokenDetails.noCacheTokens),
      cacheReadTokens: sum((usage) => usage.inputTokenDetails.cacheReadTokens),
      cacheWriteTokens: sum(
        (usage) => usage.inputTokenDetails.cacheWriteTokens,
      ),
    },
    outputTokenDetails: {
      textTokens: sum((usage) => usage.outputTokenDetails.textTokens),
      reasoningTokens: sum((usage) => usage.outputTokenDetails.reasoningTokens),
    },
  };
}
