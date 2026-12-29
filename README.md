# <img src="apps/docs/src/app/icon.svg" width="32" height="32" alt="" align="middle"> dimah-agent

The server backend for named agents. A chat sends messages to `/api/agent/support`.
Your server chooses the model, filters tools for the caller, and decides whether
the turn starts. The AI SDK handles generation and streaming.

[Quickstart](https://agent.dimah.dev/docs/quickstart) · [Documentation](https://agent.dimah.dev/docs) · [Next.js example](examples/with-nextjs)

```bash
npm i @dimah-agent/server ai
```

```ts
import { dimahAgent } from "@dimah-agent/server";

export const agents = dimahAgent({
  resolveSubject,
  agents: {
    support: {
      model,
      connect,
      policy: () => ({ tools: ["search_code"] }),
    },
  },
});
```

Supply your session lookup, AI SDK model, and tool connection. Only
`search_code` can reach the model, even if `connect` returns other tools.

| Package                                  | Use it to                                                                    |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| [`@dimah-agent/server`](packages/server) | Stream chat with `agents.handler` or run a job with `agents.api.generate`.   |
| [`@dimah-agent/usage`](packages/usage)   | Reserve credits in PostgreSQL or SQLite and settle charges from token usage. |

## Development

Use Node.js 24+ and pnpm 12+. The [example](examples/with-nextjs) includes a
local model for testing without a provider key.

```bash
pnpm install
pnpm build
pnpm check-types
pnpm lint
pnpm test
```

See the [architecture](docs/agents/architecture.md) before extending the packages.

[MIT license](LICENSE)
