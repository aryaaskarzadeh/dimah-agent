import { getAgents } from "@/lib/agents";

async function handle(request: Request) {
  const agents = await getAgents();
  return agents.handler(request);
}

export const GET = handle;
export const POST = handle;
