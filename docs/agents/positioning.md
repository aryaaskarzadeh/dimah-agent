# Positioning

How dimah-agent introduces itself. Read it before you write a tagline, a page intro, a package or repo description, the README, the landing page, the comparison, or copy that agents read (`llms.txt`, `context7.json`).

## Identity

Three lines, each with one job. Do not merge them, and keep each in the places listed.

| Line    | Copy                                     | Job                                       | Where                                                                                      |
| ------- | ---------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------ |
| Slogan  | The door in front of the AI SDK turn     | Who we are: the promise, in our own words | The line under the landing H1 and the share card title, README bold line, JSON-LD `slogan` |
| Tagline | The server backend for named agents      | What it is: the category, for search      | Landing H1, share card title, browser and search titles, the first sentence of intros      |
| Hook    | The Better Auth architecture, for agents | Where it comes from: instant recognition  | The badge above the landing H1, linked to "If you know Better Auth"                        |

The landing H1 is the tagline, so a first-time visitor learns what dimah-agent is before the promise. The slogan follows as the first sentence under it.

The slogan is ours, so it never names another project. The hook carries the Better Auth link instead, in a smaller voice. All three live in `apps/docs/src/lib/shared.ts` (`siteSlogan`, `siteTagline`, `siteHook`).

## What it is

**The server backend for named agents.**

The app keeps its users, its plans, its provider keys, and its database. The AI SDK runs the turn. dimah-agent is the door in front of that turn: the browser sends an agent name, and the server owns the model, the tools, and whether the turn starts. Credit holds live in the usage plugin.

## Canonical copy

| Use        | Copy                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Slogan     | The door in front of the AI SDK turn                                                                                                                                            |
| Tagline    | The server backend for named agents                                                                                                                                             |
| Hook       | The Better Auth architecture, for agents                                                                                                                                        |
| Meta       | The browser sends an agent name. The server owns the model, the tools, and whether the turn starts. Credit holds live in the usage plugin.                                      |
| Pull quote | "dimah-agent brings the Better Auth architecture to agent turns. You keep your users, your plans, and your keys, and dimah-agent defines the door in front of the AI SDK turn." |
| Byline     | Dimah, Creator of dimah-agent, linked to https://dimah.dev                                                                                                                      |

## Words

| Say                                        | Not                                    |
| ------------------------------------------ | -------------------------------------- |
| Named agents, the door, the server backend | Agent framework, chat SDK, LLM wrapper |
| Built on the AI SDK                        | Replaces the AI SDK                    |
| Follows the Better Auth architecture       | A Better Auth plugin                   |
