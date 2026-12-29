import serverPackage from "../../../../packages/server/package.json";

export const appName = "dimah-agent";
export const packageVersion = serverPackage.version;

export function shareImage(url: string, alt: string) {
  return { url, alt, width: 1200, height: 630, type: "image/png" };
}

export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";
export const docsContentRoute = "/llms.mdx/docs";
export const blogRoute = "/blog";
export const blogImageRoute = "/og/blog";
export const blogContentRoute = "/llms.mdx/blog";
export const rssRoute = "/rss.xml";

export const siteTagline = "The server backend for named agents";
export const siteTitle = `${appName} — ${siteTagline}`;
export const siteDescription =
  "The browser sends an agent name. The server owns the model, the tools, and whether the turn starts.";

export const siteKeywords = [
  "dimah-agent",
  "named agents",
  "ai sdk",
  "agent backend",
  "mcp",
  "useChat",
  "credit hold",
  "tool allow-list",
  "typescript",
];

export const pageBrandKeywords = [
  "dimah-agent",
  "named agents",
  "ai sdk",
] as const;

export function docsPageKeywords(title: string): string[] {
  const extra = title.toLowerCase().trim();
  const keywords: string[] = [...pageBrandKeywords];
  if (extra && !keywords.includes(extra)) keywords.push(extra);
  return keywords;
}

export const gitConfig = {
  user: "dimah-kz",
  repo: "dimah-agent",
  branch: "main",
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

export const exampleUrl = `${githubRepoUrl()}/tree/${gitConfig.branch}/examples/with-nextjs`;

export function githubContentUrl(file: string, mode: "view" | "edit") {
  const action = mode === "edit" ? "edit" : "blob";
  return `${githubRepoUrl()}/${action}/${gitConfig.branch}/${gitConfig.contentRoot}/${file}`;
}
