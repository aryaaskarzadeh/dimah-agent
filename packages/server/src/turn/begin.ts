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
import { agentError, isAgentError, type AgentError } from "../error";
import type {
  AgentPlugin,
  AgentSubject,
  TurnContext,
  TurnTrigger,
} from "../plugin/types";
import { runHooks, runSettle } from "./hooks";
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

export interface BeginInput<Subject extends AgentSubject> {
  subject: Subject;
  agentName: string;
  agent: AgentDefinition<Subject>;
  plugins: readonly AgentPlugin<Subject>[];
  userMessageId: string;
  trigger: TurnTrigger;
  request?: Request;
  messages?: UIMessage[];
  prompt?: string | ModelMessage[];
  mode: "stream" | "generate";
}

export interface GenerateOutcome {
  text: string;
  usage: LanguageModelUsage;
}

export async function begin<Subject extends AgentSubject>(
  input: BeginInput<Subject>,
): Promise<Response | GenerateOutcome> {
  const ctx: TurnContext<Subject> = {
    subject: input.subject,
    agent: input.agentName,
    userMessageId: input.userMessageId,
    trigger: input.trigger,
    request: input.request,
  };

  let admitted = false;
  let liable = false;
  let connection: AgentConnection | undefined;

  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    try {
      await connection?.close?.();
    } catch {
      // Closing MCP must not hide the turn result.
    }
  };

  let finished = false;
  const settleOnce = async (usage: LanguageModelUsage) => {
    if (finished) return;
    finished = true;
    await runSettle(input.plugins, ctx, usage);
    liable = false;
  };

  try {
    await runHooks(input.plugins, "admit", ctx);
    admitted = true;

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

    await runHooks(input.plugins, "beforeProvider", ctx);
    liable = true;

    if (input.mode === "generate") {
      const result = await generateText({
        model: input.agent.model,
        instructions: input.agent.instructions,
        prompt: input.prompt ?? "",
        tools,
        activeTools: allow,
        prepareStep,
        stopWhen,
      });
      await runSettle(input.plugins, ctx, result.usage);
      liable = false;
      await close();
      return { text: result.text, usage: result.usage };
    }

    const messages = await convertToModelMessages(input.messages ?? []);
    const result = streamText({
      model: input.agent.model,
      instructions: input.agent.instructions,
      messages,
      tools,
      activeTools: allow,
      prepareStep,
      stopWhen,
      abortSignal: input.request?.signal,
      onEnd: async (event) => {
        try {
          await settleOnce(event.usage);
        } finally {
          await close();
        }
      },
      onAbort: async (event) => {
        try {
          const usage = usageFromSteps(event.steps);
          if (usage) await settleOnce(usage);
          // No finished step: the provider may still have accepted the call.
        } finally {
          await close();
        }
      },
      onError: async () => {
        await close();
      },
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    });
  } catch (error) {
    if (liable) {
      await runHooks(input.plugins, "abandon", ctx);
    } else if (admitted) {
      await runHooks(input.plugins, "release", ctx);
    }
    await close();
    if (isAgentError(error)) throw error;
    throw error;
  }
}

function usageFromSteps(
  steps: readonly { usage: LanguageModelUsage }[],
): LanguageModelUsage | null {
  if (steps.length === 0) return null;
  let inputTokens = 0;
  let outputTokens = 0;
  let sawTokens = false;
  for (const step of steps) {
    if (step.usage.inputTokens !== undefined) {
      inputTokens += step.usage.inputTokens;
      sawTokens = true;
    }
    if (step.usage.outputTokens !== undefined) {
      outputTokens += step.usage.outputTokens;
      sawTokens = true;
    }
  }
  if (!sawTokens) return null;
  return {
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    inputTokenDetails: {
      noCacheTokens: undefined,
      cacheReadTokens: undefined,
      cacheWriteTokens: undefined,
    },
    outputTokenDetails: {
      textTokens: undefined,
      reasoningTokens: undefined,
    },
  };
}

export function asAgentError(error: unknown): AgentError {
  if (isAgentError(error)) return error;
  return agentError("INTERNAL_ERROR", "The turn failed.");
}
