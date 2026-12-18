# `@workspace/typescript-config`

Shared TypeScript configuration.

| Preset                 | Use for                                        |
| ---------------------- | ---------------------------------------------- |
| `base.json`            | NodeNext defaults (root scripts, tooling)      |
| `bundler-library.json` | `module` and `moduleResolution` set to Bundler |
| `node-library.json`    | The published package                          |
| `react-library.json`   | A React package, if one is ever justified      |
| `nextjs.json`          | The docs app                                   |

`base` keeps `noUncheckedIndexedAccess`. A package that is not ready for it overrides it locally.
