---
packages:
  "@dimah-agent/usage": minor
---

### Usage holds work on SQLite

The usage plugin reserves and settles credits on SQLite as well as Postgres. The same conditional increment keeps two overlapping turns from spending the last credit.
