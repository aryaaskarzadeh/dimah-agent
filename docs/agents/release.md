# Release

`@dimah-agent/server` and `@dimah-agent/usage` publish together on the npm `latest` dist-tag from `main`. Private workspace packages and `@workspace/*` tooling are ignored. The group is `dimah-agent` in `scripts/tegami.mts` (`syncBump`, `syncGitTag`). Do not publish an unscoped `dimah-agent` package.

`main` is the only release line. Feature work branches from `main` and merges back. `scripts/tegami.mts` picks the line from `RELEASE_BRANCH`, then `GITHUB_BASE_REF`, then `GITHUB_REF_NAME`, and refuses to version or publish on a branch missing from `lines`.

Nothing is published yet. The publish workflow is added with the first release, named `publish.yml`, because `trustedPublish` in `scripts/tegami.mts` points at that filename. Do not invent a second workflow name.

Prose: [changelog.md](./changelog.md). Do not edit `.tegami/publish-lock.yaml` or package `CHANGELOG.md` files.

## When to add a changelog

Add one when the published package changes behavior, public API, or build output:

```bash
pnpm tegami
```

Or write `.tegami/YYYY-MM-DD-slug.md` with `@dimah-agent/server` or `@dimah-agent/usage` in `packages`. Skip repo-only docs, CI, and tooling. A change that ships in both packages lists both.

## Bump types

| Type  | When                                               |
| ----- | -------------------------------------------------- |
| patch | Fix, or an internal change with no consumer effect |
| minor | Backward-compatible feature                        |
| major | Breaking API, types, or consumer contract          |

The maintainer picks the bump. A breaking change is a `major` and is listed under `#### Breaking changes`.

## Before a version

```bash
pnpm build
pnpm check-packages
pnpm check-types
pnpm lint
pnpm test
```

`pnpm check-packages` builds both libraries, checks the manifests and file lists from `pnpm pack --dry-run`, and loads each JavaScript entry point. It also checks that the usage plugin requires the matching server version and compares the example's Drizzle schema with the output of the built CLI.

For schema changes, run `pnpm --filter @dimah-agent/example-with-nextjs db:generate` and format the generated file. Check the version and table names in the database setup guide. Verify overlapping reservations and duplicate settlement with independent PostgreSQL connections as well as the local test databases.

CI runs the connection pool tests on PostgreSQL 18. To include them locally, set `DIMAH_AGENT_TEST_POSTGRES_URL` to a disposable database before running `pnpm test`. The test role needs permission to create schemas. Each test creates and removes its own schema.

After changelogs merge to `main`, `pnpm tegami ci` writes the lock, opens the version pull request, and publish runs from the workflow added with the first release.
