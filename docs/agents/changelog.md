# Changelogs

Prose rules for `.tegami/*.md`. Version lines and the publish lock stay in [release.md](./release.md). File format: [Tegami changelogs](https://tegami.fuma-nama.dev/changelog).

Nothing is published yet. Do not add a changelog for workspace, tooling, or docs-only changes. The first file appears with the first consumer-facing change of `@dimah-agent/server` or `@dimah-agent/usage`.

## Reader

Someone who installs the package and has to decide whether to upgrade. Name the call and the result. Present tense.

Leave out the pull request, the commit, "we", and file paths inside `packages/`.

## Shape

Set the bump in frontmatter. The entry title is always `###`. `#### Breaking changes` is a subsection.

```md
---
packages:
  "@dimah-agent/usage": minor
---

### Holds settle from provider usage

A turn reserves its budgets before the model is called and settles from `totalUsage`.
```

Title: the outcome, sentence case, no period.

Lead: one or two sentences. Bullets start with `- **Name.**` and hold one fact.

## Breaking changes

Every consumer break is a `#### Breaking changes` bullet. Lead with the action. A new required option and an error-code change are breaks. An additive export that keeps old calls working is not.

## Files

`YYYY-MM-DD-slug.md`. The slug is the outcome, not the version.

Do not edit `packages/*/CHANGELOG.md` or `.tegami/publish-lock.yaml`.
