/** HTTP routes the server serves. Plugin routes join this list later. */
export const AGENT_ROUTES = {
  turn: { method: "POST", path: "/:agent" },
} as const;

export interface AgentRoute {
  method: "POST";
  path: string;
}

export function publicRoutes(basePath: string): AgentRoute[] {
  return [
    {
      method: AGENT_ROUTES.turn.method,
      path: `${basePath}${AGENT_ROUTES.turn.path}`,
    },
  ];
}
