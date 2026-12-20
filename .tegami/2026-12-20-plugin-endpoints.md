---
packages:
  "@dimah-agent/server": minor
  "@dimah-agent/usage": minor
---

### Plugins can mount HTTP endpoints under their id

`createAgentEndpoint` adds a route under `/{pluginId}/`. The usage plugin serves `GET /usage/budget` when `canReadBudget` allows the signed-in subject.
