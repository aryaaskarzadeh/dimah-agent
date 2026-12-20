import { createAgentEndpoint } from "@dimah-agent/server";
import { z } from "zod";
import { usageError } from "../store/credits";
import type { UsageApi } from "./usage";

export function usageEndpoints(
  api: UsageApi,
  canReadBudget: (input: {
    subject: { id: string };
    id: string;
  }) => boolean | Promise<boolean>,
): Record<string, ReturnType<typeof createAgentEndpoint>> {
  return {
    budget: createAgentEndpoint(
      "/usage/budget",
      {
        method: "GET",
        query: z.object({ id: z.string().min(1) }),
      },
      async (ctx) => {
        const id = String(ctx.query.id);
        const allowed = await canReadBudget({ subject: ctx.subject, id });
        if (!allowed) {
          throw usageError("FORBIDDEN", "This budget is not readable.");
        }
        return api.budget({ id });
      },
    ),
  };
}
