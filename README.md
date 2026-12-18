# dimah-agent

The server gate for one model turn.

The app keeps its users, its plans, and its provider. dimah-agent is the door in front of the AI SDK: the browser sends an agent name, and the server decides the model, the tools, and whether the turn can start. Usage settles from the provider.

The package is not in this tree yet. The workspace, the release tooling, and the product decisions are. Read [docs/agents/architecture.md](docs/agents/architecture.md) before adding it.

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
| `packages/`    | The published `dimah-agent` package                  |
| `apps/`        | The docs app, after the package                      |
| `tooling/`     | Shared TypeScript, ESLint, Vitest, and tsdown config |
| `docs/agents/` | Decisions and release checklists                     |

MIT License.
