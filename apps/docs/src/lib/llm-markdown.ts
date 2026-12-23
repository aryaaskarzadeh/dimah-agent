import { siteAuthor } from "./author";
import { errorCodeTableMarkdown } from "./error-code-catalog";

/**
 * Turns the MDX components that only render in the browser into Markdown,
 * so the `.md` twin of a page and `llms-full.txt` carry the same content:
 *
 * - `<ErrorCodeTable />` becomes the error catalog table.
 * - `<AuthorQuote>…</AuthorQuote>` becomes a blockquote signed by its author.
 *
 * `<Flow>` diagrams are dropped by the Markdown pass. Pages describe each
 * flow in prose or a table too.
 */
export function inlineMdxComponents(markdown: string): string {
  return markdown
    .replaceAll(/<Flow\b[^>]*\/>/g, "")
    .replaceAll(
      /<ErrorCodeTable(?:\s+raisedBy="(server|usage)")?\s*\/>/g,
      (_, raisedBy?: "server" | "usage") => errorCodeTableMarkdown(raisedBy),
    )
    .replaceAll(
      /<AuthorQuote\b[^>]*>([\s\S]*?)<\/AuthorQuote>/g,
      (_, body: string) => authorQuote(body),
    );
}

function authorQuote(body: string): string {
  const byline = `— [${siteAuthor.name}](${siteAuthor.url}), ${siteAuthor.title.toLowerCase()}`;
  return [...body.trim().split("\n"), "", byline]
    .map((line) => (line.trim() ? `> ${line.trim()}` : ">"))
    .join("\n");
}
