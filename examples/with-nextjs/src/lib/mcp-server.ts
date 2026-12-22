import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { userIdFromMcpToken } from "./mcp-token";

const files = [
  {
    path: "src/lib/agents.ts",
    text: "The support agent opens MCP in connect() and keeps only the tools policy names.",
  },
  {
    path: "src/lib/model.ts",
    text: "OPENAI_API_KEY selects the live model. Without it the example uses a local mock.",
  },
  {
    path: "docs/agents/architecture.md",
    text: "A credit hold is reserved before the provider is called, then settled from usage.",
  },
];

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "search_code",
      {
        description: "Search the example repository.",
        inputSchema: z.object({ query: z.string() }),
      },
      async ({ query }) => {
        const needle = query.trim().toLowerCase();
        const hits = files.filter(
          (file) =>
            file.path.toLowerCase().includes(needle) ||
            file.text.toLowerCase().includes(needle),
        );
        return {
          content: [
            {
              type: "text",
              text:
                hits.length > 0
                  ? hits.map((file) => `${file.path}: ${file.text}`).join("\n")
                  : `No files matched ${query}.`,
            },
          ],
        };
      },
    );
    server.registerTool(
      "create_issue",
      {
        description: "Open an issue.",
        inputSchema: z.object({ title: z.string() }),
      },
      async ({ title }) => ({
        content: [{ type: "text", text: `Opened issue: ${title}` }],
      }),
    );
  },
  { serverInfo: { name: "dimah-agent-example", version: "0.0.1" } },
);

async function verifyToken(
  _request: Request,
  bearerToken?: string,
): Promise<AuthInfo | undefined> {
  const userId = userIdFromMcpToken(bearerToken);
  if (!userId || !bearerToken) return undefined;
  return {
    token: bearerToken,
    clientId: userId,
    scopes: ["tools"],
  };
}

/** Authenticated MCP endpoint. connect() calls this with the subject's token. */
export const mcpHandler = withMcpAuth(handler, verifyToken, {
  required: true,
  requiredScopes: ["tools"],
});
