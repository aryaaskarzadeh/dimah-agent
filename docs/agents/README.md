# Maintainer agent docs

Not a map of the repo. The packages live under `packages/`.

| Layer                             | Role                                                     |
| --------------------------------- | -------------------------------------------------------- |
| Root [AGENTS.md](../../AGENTS.md) | Always on. Invariants and how work is chosen.            |
| This directory                    | The product decisions, and the checklists for a release. |

[architecture.md](./architecture.md) is the settled shape: server, usage plugin, and what comes later. Its Open section is the only place for a decision that is not made yet. When a decision becomes visible in code, delete it from that file and leave the constraint.

Do not copy a dimah-s3 package this file does not name. React, a CLI, framework adapters, and a third-party plugin SDK wait for the triggers in the architecture.

| File                                 | Read when                                               |
| ------------------------------------ | ------------------------------------------------------- |
| [architecture.md](./architecture.md) | Adding a package or a feature, or continuing the design |
| [changelog.md](./changelog.md)       | Writing or editing a `.tegami` changelog                |
| [release.md](./release.md)           | Tegami version bump / publish                           |
| [docs.md](./docs.md)                 | Writing a docs page                                     |
| [positioning.md](./positioning.md)   | Tagline, landing, and agent-facing copy                 |
