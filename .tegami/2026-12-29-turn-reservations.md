---
packages:
  "@dimah-agent/server": minor
  "@dimah-agent/usage": minor
---

### A retry keeps its own credit reservation

`handler` and `api.generate` give each attempt a unique `attemptId`. A late callback from an expired turn cannot spend or release a retry's credits.

- **Admission.** A denial by a later plugin releases earlier reservations before the model starts.
- **Settlement.** Concurrent workers adjust each budget once, even when cleanup overlaps with settlement.
- **SQLite.** Drizzle with `better-sqlite3` rolls back the full reservation when any budget is short.
- **Plugins.** A failing final hook still lets the other plugins finish and the tool connection close.
- **Pricing.** `toCredits` receives typed token details, including cached input and reasoning tokens from completed steps on abort.
