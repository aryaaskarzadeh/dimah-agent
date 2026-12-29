---
packages:
  "@dimah-agent/server": major
  "@dimah-agent/usage": major
---

### Inspect turn failures and usage history

`onError` reports the phase and attempt ID even after streaming starts. Use the same ID with `agents.usage.getHold()` to inspect the reservation.

- **Generation.** Agents accept `maxOutputTokens` and `timeoutMs`, and jobs accept an `abortSignal`.
- **Charges.** Interrupted jobs settle completed steps with reported usage.
- **Pricing.** Each hold records the configured model, provider, optional pricing version and metadata, and reported cache and reasoning counts.
- **History.** `listHolds()` and `summary()` read retained attempts from server code.
- **Retention.** `pruneHistory()` removes closed attempts while preserving balances and settled replay keys.

#### Breaking changes

- **Chat.** Move system messages into agent instructions or `prepareMessages`. Browser system messages return `INVALID_BODY`.
- **Failures.** Catch `AgentError` in jobs and inspect `cause` on the server for unexpected failures. Turn errors expose `attemptId` and `retryable`.
- **Custom ledgers.** Implement the four history methods on `UsageLedger`.
