# dimah-agent

The server backend for named agents in an app.

The app keeps its users, its plans, its provider, and its database. The AI SDK runs the turn. dimah-agent is the door in front of it: the browser sends an agent name, and the server decides the model, the tools, and whether the turn can start. Credit holds live in the usage plugin.

The packages live under `packages/`. Read [docs/agents/architecture.md](docs/agents/architecture.md) before changing them.

## Workspace

pnpm and Turbo. Node 24 or newer.

```bash
pnpm install
pnpm lint
pnpm check-types
pnpm test
```

| Path           | What lands there                                     |
| -------------- | ---------------------------------------------------- |
| `packages/`    | `@dimah-agent/server` and `@dimah-agent/usage`       |
| `examples/`    | The Next.js demo of a named-agent turn               |
| `apps/`        | The docs app, after those packages                   |
| `tooling/`     | Shared TypeScript, ESLint, Vitest, and tsdown config |
| `docs/agents/` | Decisions and release checklists                     |

MIT License.
