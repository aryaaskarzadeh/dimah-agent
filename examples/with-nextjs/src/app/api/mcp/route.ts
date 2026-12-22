import { ensureExample } from "@/lib/ensure";
import { mcpHandler } from "@/lib/mcp-server";

async function handle(request: Request) {
  await ensureExample();
  return mcpHandler(request);
}

export { handle as GET, handle as POST };
