---
packages:
  "@dimah-agent/server": patch
  "@dimah-agent/usage": patch
---

### Plugin handlers receive typed inputs

`createAgentEndpoint` infers the validated query and body from the supplied schemas. Invalid inputs return `400 INVALID_BODY`.

- **Agent lookup.** Only registered agent names can start a turn.
- **Tool choice.** A step cannot force a tool outside the active allow-list.
- **Types.** A plugin without methods preserves the types of other plugins' methods. SQL apps can import the Prisma adapter without MongoDB types.
- **Migrations.** `migrate` propagates a failed version check before attempting to create tables.
