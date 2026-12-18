---
description: dimah-agent workspace — build only the gate that is worth building; read docs/agents before widening it
alwaysApply: true
---

# dimah-agent

This repository is the library workspace for **dimah-agent**, the server gate for one model turn. It is not an agent framework and not an app. The published package is not in the tree yet. Add it under `packages/` when implementation starts. The docs app under `apps/` comes after that package works.

pnpm + Turbo. Tegami versions and publishes. From the root: `pnpm lint`, `pnpm check-types`, `pnpm test`.

The product decisions live in [docs/agents/architecture.md](docs/agents/architecture.md). Read that file before adding a package, a table, an endpoint, or a feature. Continue design there. Do not reopen a settled decision unless the code proved it wrong.

## How this codebase chooses work

Build the part that is still wrong when every existing library is used. Prefer the AI SDK, `@ai-sdk/mcp`, and the app's own auth over anything this repo would reimplement. dimah-s3 and Better Auth are the reference for shape and taste: one server instance, `handler` for HTTP, `api` for in-process calls, the app's database, stable error codes, and policy left in the app. Copy that shape only where [architecture.md](docs/agents/architecture.md) says it earns its place. A plugin system, a browser client, a React package, framework adapters, and a CLI are not part of the skeleton.

## Invariants

- The workspace root is `dimah-agent-workspace` and is private. The npm name `dimah-agent` stays free for the published package. pnpm cannot have two workspace packages with one name.
- One published package until a second consumer-facing surface exists. Do not split `core` / `server` / `db` in advance.
- The browser sends an agent name. The server owns the model, the tools, and whether the turn starts. Provider keys stay on the server.
- Auth, plan limits, and model prices stay in app callbacks. The library owns the atomic hold and the settlement against provider usage.
- A storage failure denies the turn. It never allows one.
- Changelogs for published behavior go under `.tegami/`. Do not edit `.tegami/publish-lock.yaml` or a package `CHANGELOG.md` by hand.
- Commit when asked. Never `git push` unless the human explicitly asks.

## Layout

| Path                 | Role                                                         |
| -------------------- | ------------------------------------------------------------ |
| `packages/`          | Published packages. Empty until the gate is added.           |
| `apps/`              | The docs app, after the package.                             |
| `examples/`          | Workspace demos, after there is a call to make.              |
| `tooling/`           | Private shared config. Not published.                        |
| `docs/agents/`       | Checklists and the product decisions. Not a map of the tree. |
| `scripts/tegami.mts` | Release lines and the `dimah-agent` publish group.           |

## Checklists

| File                                           | Read when                                         |
| ---------------------------------------------- | ------------------------------------------------- |
| [architecture.md](docs/agents/architecture.md) | What to build, what to reuse, and what not to add |
| [changelog.md](docs/agents/changelog.md)       | Writing a `.tegami` changelog                     |
| [release.md](docs/agents/release.md)           | Version bump or publish                           |
