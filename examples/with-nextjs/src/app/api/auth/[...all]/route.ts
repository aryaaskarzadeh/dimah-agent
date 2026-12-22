import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { ensureExample } from "@/lib/ensure";

const handler = toNextJsHandler(auth);

export async function GET(request: Request) {
  await ensureExample();
  return handler.GET(request);
}

export async function POST(request: Request) {
  await ensureExample();
  return handler.POST(request);
}
