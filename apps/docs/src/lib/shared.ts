import serverPackage from "../../../../packages/server/package.json";

export const appName = "dimah-agent";
export const packageVersion = serverPackage.version;
/**
 * `openGraph.images` and `twitter.images` for a generated card, with the size
 * and type crawlers read before they fetch it. Cards are 1200×630 PNGs.
 */
export function shareImage(url: string, alt: string) {
  return { url, alt, width: 1200, height: 630, type: "image/png" };
}

export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";
export const docsContentRoute = "/llms.mdx/docs";
export const blogRoute = "/blog";
export const blogImageRoute = "/og/blog";
export const blogContentRoute = "/llms.mdx/blog";
/** RSS 2.0 feed of the blog. */
export const rssRoute = "/rss.xml";

/*
 * The identity lines. `docs/agents/positioning.md` says where each one goes
 * and lists every other copy of them.
 */
/** The slogan: the line under the landing H1 and under the share card title. */
export const siteSlogan = "The door in front of the AI SDK turn";
/**
 * What dimah-agent is: the landing H1 and the share card title (both split at
 * `" for "`), the browser tab, and search titles.
 */
export const siteTagline = "The server backend for named agents";
/** Where the architecture comes from: the badge above the landing H1. */
export const siteHook = "The Better Auth architecture, for agents";
export const siteTitle = `${appName} — ${siteTagline}`;
export const siteDescription =
  "The browser sends an agent name. The server owns the model, the tools, and whether the turn starts. Credit holds live in the usage plugin.";

/** Site-wide terms for the homepage, layout, and JSON-LD — not copied onto every docs page. */
export const siteKeywords = [
  "ai sdk",
  "ai sdk 7",
  "named agents",
  "agent backend",
  "llm",
  "mcp",
  "model context protocol",
  "streamText",
  "generateText",
  "useChat",
  "credit hold",
  "usage quota",
  "tool allow-list",
  "dimah agent",
  "dimah-agent",
  "better auth architecture",
  "next.js",
  "typescript",
  "drizzle",
  "prisma",
  "kysely",
];

/** Brand terms for per-page docs meta. */
export const pageBrandKeywords = [
  "dimah-agent",
  "dimah agent",
  "ai sdk",
  "named agents",
] as const;

export function docsPageKeywords(title: string): string[] {
  const extra = title.toLowerCase().trim();
  const keywords: string[] = [...pageBrandKeywords];
  if (extra && !keywords.includes(extra)) {
    keywords.push(extra);
  }
  return keywords;
}

export const gitConfig = {
  user: "dimah-kz",
  repo: "dimah-agent",
  branch: "main",
  /** Where this app's `content/` folder sits in the repository. */
  contentRoot: "apps/docs/content",
};

export const xProfileUrl = "https://x.com/dimahkzx";

export const npmPackageUrls = [
  "https://www.npmjs.com/package/@dimah-agent/server",
  "https://www.npmjs.com/package/@dimah-agent/usage",
] as const;

export function githubRepoUrl() {
  return `https://github.com/${gitConfig.user}/${gitConfig.repo}`;
}

/**
 * A file of `content/` on GitHub (`docs/server/(concepts)/handler.mdx`):
 * `view` shows it, `edit` opens it in GitHub's editor.
 */
export function githubContentUrl(file: string, mode: "view" | "edit") {
  const action = mode === "edit" ? "edit" : "blob";
  return `${githubRepoUrl()}/${action}/${gitConfig.branch}/${gitConfig.contentRoot}/${file}`;
}
