# packages/

Published libraries. This directory is empty on purpose.

The first two packages are `@dimah-agent/server` and `@dimah-agent/usage`. The workspace root is named `dimah-agent-workspace` and stays private. Do not publish an unscoped `dimah-agent` package. pnpm rejects two workspace packages with the same name.

Read [docs/agents/architecture.md](../docs/agents/architecture.md) before adding either package. Server does not import the usage plugin. Usage peers on server. Do not add React, a CLI, or a `core` package until that file says the trigger is met.

A package, once added, uses:

- `@workspace/typescript-config/node-library.json`
- `@workspace/eslint-config/base`
- `@workspace/tsdown-config` for the bundle, then `tsc` for declarations, then `node ../../tooling/tsdown-config/dts-extensions.mjs`
- `@workspace/vitest-config` for tests
