import { errorCodeTableMarkdown } from "./error-code-catalog";

/** Turns MDX that only renders in the browser into Markdown. */
export function inlineMdxComponents(markdown: string): string {
  return markdown.replaceAll(
    /<ErrorCodeTable(?:\s+raisedBy="(server|usage)")?\s*\/>/g,
    (_, raisedBy?: "server" | "usage") => errorCodeTableMarkdown(raisedBy),
  );
}
