# Product docs

Rules for `apps/docs/content/docs/`. Every page is read twice: as HTML at `/docs/<page>`, and as Markdown at `/docs/<page>.md` and in `/llms-full.txt`, which coding agents fetch. Write for both.

## Navigation

Three sidebar tabs, one root folder each. Each page lives in exactly one tab.

| Tab         | Folder                     | URL              | Holds                                                                  |
| ----------- | -------------------------- | ---------------- | ---------------------------------------------------------------------- |
| Get Started | `(framework)/` (URL group) | `/docs/*`        | Introduction, quickstart, comparison, app guides, issue reports        |
| Server      | `server/`                  | `/docs/server/*` | `@dimah-agent/server`: setup, handler, tools, connect, plugins, errors |
| Usage       | `usage/`                   | `/docs/usage/*`  | `@dimah-agent/usage`: holds, quote, budgets, schema, adapters          |

- Order pages in `meta.json`. Group with `---Label---` separators. To collapse a group, put its pages in a folder named in parentheses, so it stays out of the URL.
- Link other pages with absolute paths: `/docs/server/handler`.

## Voice

- Second person, present tense, active voice.
- Open with what the thing is and when to use it, in one or two sentences. Then show code.
- One idea per paragraph. Short sentences. American English. Sentence-case headings.
- Code before prose. Every page has an example a reader can paste.
- No "simply", "just", "easy", "powerful", or marketing adjectives.
- Describe dimah-agent itself with the tagline and words in [positioning.md](./positioning.md).

## Frontmatter

- `title`: a short noun phrase, or the export name.
- `description`: one sentence, at most about 160 characters, ending with a period.
- Quote a value that contains `: `.
- `icon`: a Lucide name, on section index pages and a few landmark pages only.

## API reference tables

Write a Markdown table. `AutoTypeTable` is not used: its output is not in the Markdown twin.

## MDX components

Available everywhere: `Callout`, `Cards`/`Card`, `Tabs`/`Tab`, `Accordions`/`Accordion`, `Steps`/`Step`, `Files`, `Flow`, `ErrorCodeTable`, `AuthorQuote`.

- `ErrorCodeTable` is generated from the server and usage catalogs and becomes a Markdown table in the twin.
- `AuthorQuote` holds "Why I built dimah-agent" only.
- `Flow` is drawn only in HTML; the Markdown twin drops it. Describe the same steps in prose or a table next to it.

## Before you finish

1. `pnpm --filter docs check-types` and `pnpm --filter docs lint`.
2. Open the page in the dev server, and its `.md` twin.
3. `pnpm --filter docs build`.
