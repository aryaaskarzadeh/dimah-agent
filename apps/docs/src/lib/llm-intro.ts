import {
  docsRoute,
  githubRepoUrl,
  npmPackageUrls,
  xProfileUrl,
} from "./shared";
import { getSiteUrl, PRODUCTION_SITE_ORIGIN } from "./site-url";

export const LLM_PAGE_PRIORITY = [
  "/docs",
  "/docs/quickstart",
  "/docs/turn",
  "/docs/handler",
  "/docs/generate",
  "/docs/agents",
  "/docs/tools",
  "/docs/mcp",
  "/docs/plugins",
  "/docs/errors",
  "/docs/usage",
  "/docs/usage/holds",
  "/docs/usage/quote",
  "/docs/usage/budgets",
  "/docs/usage/schema",
] as const;

export const llmMarkdownHeaders = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
} as const;

export const llmCorpusHeaders = {
  ...llmMarkdownHeaders,
  "X-Robots-Tag": "noindex",
} as const;

export function markdownPageHeaders(htmlPathname: string) {
  const canonical = new URL(htmlPathname, getSiteUrl().origin).href;

  return {
    ...llmMarkdownHeaders,
    Link: `<${canonical}>; rel="canonical", </llms.txt>; rel="describedby"`,
    Vary: "Accept",
  };
}

export function absolutizeMarkdownUrls(markdown: string, origin: string) {
  return markdown.replaceAll("](/", `](${origin}/`);
}

export function toMarkdownTwinUrls(markdown: string, origin: string) {
  const docsBase = `${origin}${docsRoute}`;

  return markdown.replaceAll(/\[[^\]]+\]\([^)]+\)/g, (full) => {
    const splitAt = full.indexOf("](");
    const title = full.slice(1, splitAt);
    const url = full.slice(splitAt + 2, -1);
    if (!url.startsWith(docsBase)) return full;
    if (/\.(?:md|mdx|txt)$/i.test(url)) return full;
    return `[${title}](${url}.md)`;
  });
}

export function llmDecisionSheet(): string {
  return `# dimah-agent

> The server backend for named agents. The browser sends an agent name. The server owns the model, the tools, and whether the turn starts. The AI SDK runs the model call, the tool loop, and useChat.

One \`dimahAgent()\` instance. \`handler\` for HTTP. \`api.generate\` for a job. Both use one begin path. \`usage()\` reserves credits before the provider. The app keeps session, plans, prices, keys, and the database.

Install: \`npm i @dimah-agent/server ai\`. Charge with \`npm i @dimah-agent/usage\`. Same version on both \`@dimah-agent/*\` packages. Node 24+. Peer \`ai\` ^7.1.15.

- Browser sends an agent name. Never a model id, provider key, or tool list.
- \`resolveSubject\` reads the session. Missing subject: \`SUBJECT_REQUIRED\` 401. Unknown agent: \`AGENT_UNKNOWN\` 404.
- \`policy\` returns the allow-list. The server filters tools, then intersects again on every \`prepareStep\`.
- \`connect\` opens MCP for the subject. The library does not see or store a raw token.
- Without \`usage()\`: subject + known agent + tool filter. No ledger.
- With \`usage()\`: reserve every budget in one transaction, or none. Hold: pending → liable → settled or released. Settle from end-event \`usage\` (sum of every step). \`toCredits\` returns an integer. Storage error denies the turn.
- User message id: \`id\` of the last \`user\` message. Replay after settle: \`TURN_SETTLED\`. Open hold: \`TURN_IN_PROGRESS\`. \`regenerate-message\` after settle reserves again.
- \`GET {basePath}/usage/budget?id=\` when \`canReadBudget\` allows. \`agents.usage.releaseExpired()\` from a cron.
- App does not install \`fumadb\`. Schema: \`runCli\` or \`migrate(client)\`.
- Docs: ${PRODUCTION_SITE_ORIGIN}${docsRoute}. Repo: ${githubRepoUrl()}.
`;
}

export function llmFileLists(origin = getSiteUrl().origin): string {
  return `## Packages

- [@dimah-agent/server](${npmPackageUrls[0]}): instance, handler, generate, allow-list, plugins
- [@dimah-agent/usage](${npmPackageUrls[1]}): credit hold, settlement, schema, adapters

## Optional

- [Full docs dump](${origin}/llms-full.txt)
- [GitHub](${githubRepoUrl()})
- [X](${xProfileUrl})
`;
}
