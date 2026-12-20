---
packages:
  "@dimah-agent/server": minor
---

### The handler routes turns through better-call

`handler` serves `POST /api/agent/:agent` by default. `agents.routes` lists the routes at runtime. A path the router does not serve returns `ROUTE_NOT_FOUND`.
