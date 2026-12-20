---
packages:
  "@dimah-agent/server": minor
  "@dimah-agent/usage": minor
---

### Named agents start only after the server admits the turn

`dimahAgent` serves a chat turn at `/api/agent/:agent`. The model and the tool allow-list stay on the server. `usage()` reserves every budget before the model is called and settles from provider usage.
