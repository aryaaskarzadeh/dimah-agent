---
description: dimah-agent workspace — server backend for named agents; read docs/agents before widening it
alwaysApply: true
---

# dimah-agent

This repository is the library workspace for **dimah-agent**, the server backend for named agents in an app. It is not an agent framework and not an app. The AI SDK runs the turn. This library owns the door: the agent name, the tool allow-list, and, through the usage plugin, the credit hold.

`@dimah-agent/server` and `@dimah-agent/usage` live under `packages/`. The docs app lives under `apps/docs`.

pnpm + Turbo. Tegami versions and publishes. From the root: `pnpm lint`, `pnpm check-types`, `pnpm test`.

The product decisions live in [docs/agents/architecture.md](docs/agents/architecture.md). Read that file before adding a package, a table, an endpoint, or a feature. Continue design in its Open section. Do not reopen a settled decision unless the code proved it wrong.

## How this codebase chooses work

Build the part that is still wrong when the AI SDK, `@ai-sdk/mcp`, and the app's own auth are already used. dimah-s3 and Better Auth are the reference for shape: one server instance, `handler` for HTTP, `api` for in-process calls, plugins for optional behavior, the app's database, stable error codes, and policy left in the app.

The first two packages are the server and the usage plugin. A React package, a CLI, framework adapters, and a third-party plugin SDK are later, and only for the triggers in [architecture.md](docs/agents/architecture.md).

## Invariants

- The workspace root is `dimah-agent-workspace` and is private. Published packages are `@dimah-agent/*`. Do not publish an unscoped `dimah-agent` package. pnpm cannot have two workspace packages with one name.
- `@dimah-agent/server` does not import FumaDB, the usage plugin, React, or a framework. `@dimah-agent/usage` owns the schema.
- The browser sends an agent name. The server owns the model, the tools, and whether the turn starts. Provider keys stay on the server.
- Auth, plan limits, and model prices stay in app callbacks. The usage plugin owns the atomic hold and the settlement against provider usage.
- A plugin must not start the model. `streamText` and `generateText` run only on the server begin path. `handler` and `api.generate` both use that path.
- A storage failure denies the turn. It never allows one.
- Changelogs for published behavior go under `.tegami/`. Do not edit `.tegami/publish-lock.yaml` or a package `CHANGELOG.md` by hand.
- Commit when asked. Never `git push` unless the human explicitly asks.

## Layout

| Path                 | Role                                                             |
| -------------------- | ---------------------------------------------------------------- |
| `packages/`          | `@dimah-agent/server` and `@dimah-agent/usage`.                  |
| `apps/`              | The docs app.                                                    |
| `examples/`          | Workspace demos, after there is a call to make.                  |
| `tooling/`           | Private shared config. Not published.                            |
| `docs/agents/`       | Product decisions and release checklists. Not a map of the tree. |
| `scripts/tegami.mts` | Release lines and the `dimah-agent` publish group.               |

## Checklists

| File                                           | Read when                                         |
| ---------------------------------------------- | ------------------------------------------------- |
| [architecture.md](docs/agents/architecture.md) | What to build, what to reuse, and what not to add |
| [changelog.md](docs/agents/changelog.md)       | Writing a `.tegami` changelog                     |
| [release.md](docs/agents/release.md)           | Version bump or publish                           |
| [docs.md](docs/agents/docs.md)                 | Writing a docs page                               |
| [positioning.md](docs/agents/positioning.md)   | Tagline, landing, and agent-facing copy           |
