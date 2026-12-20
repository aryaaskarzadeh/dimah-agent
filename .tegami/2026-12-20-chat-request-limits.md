---
packages:
  "@dimah-agent/server": minor
---

### Chat requests are capped and checked before a turn starts

`handler` accepts only `application/json`, rejects a body over `maxRequestBodySize`, and validates messages with the AI SDK. An abort settles from finished steps when those steps reported tokens.
