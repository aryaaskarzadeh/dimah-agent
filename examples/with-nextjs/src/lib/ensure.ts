import { getMigrations } from "better-auth/db/migration";
import { auth } from "./auth";
import { usageClient } from "./db";
import { DEMO_EMAIL, DEMO_NAME, DEMO_PASSWORD } from "./session";
import { sqlite } from "./sqlite";

const globalForExample = globalThis as typeof globalThis & {
  exampleReady?: Promise<void>;
};

async function seedDemoUser() {
  const existing = sqlite()
    .prepare("select id from user where email = ?")
    .get(DEMO_EMAIL) as { id: string } | undefined;
  if (existing) return;
  await auth.api.signUpEmail({
    body: {
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    },
  });
}

async function prepareExample() {
  await usageClient();
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
  await seedDemoUser();
}

/** Create usage tables, Better Auth tables, and the demo user once. */
export function ensureExample() {
  globalForExample.exampleReady ??= prepareExample();
  return globalForExample.exampleReady;
}
