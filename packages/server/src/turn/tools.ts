import type { PrepareStepFunction, ToolSet } from "ai";

/** Keep only the tools the allow-list names and the connection actually returned. */
export function filterTools(tools: ToolSet, allow: readonly string[]): ToolSet {
  const allowed = new Set(allow);
  return Object.fromEntries(
    Object.entries(tools).filter(([name]) => allowed.has(name)),
  );
}

/**
 * Intersect the allow-list on every step. `prepareStep` can turn a tool back
 * on, so filtering the tool object once is not enough.
 */
export function wrapPrepareStep(
  allow: readonly string[],
  prepareStep: PrepareStepFunction<ToolSet> | undefined,
): PrepareStepFunction<ToolSet> {
  const allowed = new Set(allow);
  return async (options) => {
    const next = (prepareStep ? await prepareStep(options) : {}) ?? {};
    const activeTools = (next.activeTools ?? allow).filter((name) =>
      allowed.has(name),
    );
    if (
      typeof next.toolChoice === "object" &&
      !activeTools.includes(next.toolChoice.toolName)
    ) {
      return { ...next, activeTools, toolChoice: "none" };
    }
    return {
      ...next,
      activeTools,
    };
  };
}
