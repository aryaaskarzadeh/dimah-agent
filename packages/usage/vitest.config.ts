import { packageConfig } from "@workspace/vitest-config";

export default packageConfig(import.meta.dirname, {
  name: "usage",
  // Each database test boots SQLite or a PGlite instance.
  testTimeout: 30_000,
  hookTimeout: 30_000,
});
