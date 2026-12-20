# examples/

Workspace demos. Keep examples inside the workspace (`examples/*` is already a pnpm workspace glob) so they depend on `workspace:*` and CI typechecks them.

| Path                           | What it shows                                                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| [`with-nextjs`](./with-nextjs) | `create-next-app` + shadcn. `useChat` talks to `agents.handler`. Usage holds credits on SQLite through Drizzle. |
