import type { LanguageModelUsage } from "ai";
import type { AgentPlugin, AgentSubject, TurnContext } from "../plugin/types";

/** Every admitted plugin gets a chance to finish, even if an earlier hook fails. */
export async function finishHooks<Subject extends AgentSubject>(
  plugins: readonly AgentPlugin<Subject>[],
  ctx: TurnContext<Subject>,
  outcome: "release" | "abandon" | LanguageModelUsage,
): Promise<void> {
  const list = typeof outcome === "string" ? plugins.toReversed() : plugins;
  let failure: { error: unknown } | undefined;
  for (const { hooks } of list) {
    try {
      if (typeof outcome === "string") {
        await hooks?.[outcome]?.(ctx);
      } else {
        await hooks?.settle?.({ ...ctx, usage: outcome });
      }
    } catch (error) {
      failure ??= { error };
    }
  }
  if (failure) throw failure.error;
}
