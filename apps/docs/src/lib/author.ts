/**
 * The creator of dimah-agent: the byline under "Why I built dimah-agent" and
 * its landing quote, and the author in the site's JSON-LD.
 *
 * Node runs `src/lib/llm-markdown.ts`, which imports this module, so it stays
 * free of JSX and of the `@/` alias.
 */
export const siteAuthor = {
  name: "Dimah",
  title: "Creator of dimah-agent",
  url: "https://dimah.dev",
  image: "/dimah-avatar.png",
  github: "https://github.com/dimah-kz",
  x: "https://x.com/dimahkzx",
} as const;
