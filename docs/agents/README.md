# Maintainer agent docs

Not a map of the repo. The published package is not in the tree yet.

| Layer                             | Role                                                     |
| --------------------------------- | -------------------------------------------------------- |
| Root [AGENTS.md](../../AGENTS.md) | Always on. Invariants and how work is chosen.            |
| This directory                    | The product decisions, and the checklists for a release. |

If an agent can see it in source, it does not belong here. [architecture.md](./architecture.md) is the exception: it is the settled design for a package that does not exist yet. When the package lands, move anything that has become visible in code out of that file and leave the constraints.

| File                                 | Read when                                               |
| ------------------------------------ | ------------------------------------------------------- |
| [architecture.md](./architecture.md) | Adding a package or a feature, or continuing the design |
| [changelog.md](./changelog.md)       | Writing or editing a `.tegami` changelog                |
| [release.md](./release.md)           | Tegami version bump / publish                           |
