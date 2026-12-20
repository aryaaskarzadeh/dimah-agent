/** HTTP routes the server serves. Plugin routes join this list at startup. */
export const AGENT_ROUTES = {
  turn: { method: "POST", path: "/:agent" },
} as const;

export interface AgentRoute {
  method: string;
  path: string;
}

export function publicRoutes(
  basePath: string,
  pluginRoutes: readonly AgentRoute[] = [],
): AgentRoute[] {
  return [
    {
      method: AGENT_ROUTES.turn.method,
      path: `${basePath}${AGENT_ROUTES.turn.path}`,
    },
    ...pluginRoutes.map((route) => ({
      method: route.method,
      path: `${basePath}${route.path}`,
    })),
  ];
}
