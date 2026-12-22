import { packageConfig } from "@workspace/vitest-config";

export default packageConfig(import.meta.dirname, {
  name: "usage",
  // Each database test boots SQLite, PGlite, or a Prisma client.
  testTimeout: 60_000,
  hookTimeout: 60_000,
});
