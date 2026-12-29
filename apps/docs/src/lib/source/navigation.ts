/** Document title of a docs page. The docs tree has no package tabs. */
export function documentTitle(title: string, _path: string): string {
  return title;
}

export function sectionName(path: string): string {
  if (path.startsWith("usage/")) return "Usage";
  if (["index.mdx", "quickstart.mdx", "turn.mdx"].includes(path))
    return "Getting started";
  return "Server";
}
