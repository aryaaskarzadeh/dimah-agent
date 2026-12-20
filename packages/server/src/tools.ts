import type { PrepareStepFunction, ToolSet } from "ai";

/** Keep only the tools the allow-list names and the connection actually returned. */
export function filterTools(tools: ToolSet, allow: readonly string[]): ToolSet {
  const allowed = new Set(allow);
  const filtered: ToolSet = {};
  for (const [name, tool] of Object.entries(tools)) {
    if (allowed.has(name)) filtered[name] = tool;
  }
  return filtered;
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
    const requested = next.activeTools ?? allow;
    return {
      ...next,
      activeTools: requested.filter((name) => allowed.has(name)),
    };
  };
}
