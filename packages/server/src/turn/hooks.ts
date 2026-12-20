import type { LanguageModelUsage } from "ai";
import type { AgentPlugin, AgentSubject, TurnContext } from "../plugin/types";

type TurnHook = "admit" | "beforeProvider" | "release" | "abandon";

/** Admission runs in plugin order. Release and abandon run in reverse. */
export async function runHooks<Subject extends AgentSubject>(
  plugins: readonly AgentPlugin<Subject>[],
  hook: TurnHook,
  ctx: TurnContext<Subject>,
): Promise<void> {
  const list =
    hook === "release" || hook === "abandon" ? [...plugins].reverse() : plugins;
  for (const plugin of list) {
    const fn = plugin.hooks?.[hook];
    if (fn) await fn(ctx);
  }
}

export async function runSettle<Subject extends AgentSubject>(
  plugins: readonly AgentPlugin<Subject>[],
  ctx: TurnContext<Subject>,
  usage: LanguageModelUsage,
): Promise<void> {
  for (const plugin of plugins) {
    await plugin.hooks?.settle?.({ ...ctx, usage });
  }
}
