# tooling/

Private workspace configs. Not published.

| Package                        | Role                                         |
| ------------------------------ | -------------------------------------------- |
| `@workspace/eslint-config`     | Shared ESLint flat config                    |
| `@workspace/typescript-config` | Shared `tsconfig` presets                    |
| `@workspace/tsdown-config`     | Shared tsdown config for a published package |
| `@workspace/vitest-config`     | Shared Vitest config                         |

`typescript-eslint` still parses with TypeScript 6 (`npm:@typescript/typescript6`) while the repo compiles with TypeScript 7. Keep that pin until typescript-eslint lists TypeScript 7 as a peer.

React and Next presets are JSON only (`react-library.json`, `nextjs.json`). ESLint configs for React and Next are added with the docs app, not before.
