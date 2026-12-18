# packages/

Published libraries. This directory is empty on purpose.

The first package is the npm package `dimah-agent`. The workspace root is named `dimah-agent-workspace` so that name stays available. pnpm rejects two workspace packages with the same name.

Read [docs/agents/architecture.md](../docs/agents/architecture.md) before adding it. Do not split it into `core`, `server`, and `db` until a second consumer-facing surface exists.

A package, once added, uses:

- `@workspace/typescript-config/node-library.json`
- `@workspace/eslint-config/base`
- `@workspace/tsdown-config` for the bundle, then `tsc` for declarations, then `node ../../tooling/tsdown-config/dts-extensions.mjs`
- `@workspace/vitest-config` for tests
