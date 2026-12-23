export type Section = "framework" | "server" | "usage";

/** Sidebar tab of a docs path (`server/handler`, `usage/holds`). */
export function getSection(path: string | undefined): Section {
  const dir = path?.split("/")[0];
  if (dir === "server" || dir === "usage") return dir;
  return "framework";
}

const sectionLabels: Record<Section, string | null> = {
  framework: null,
  server: "Server",
  usage: "Usage",
};

/** Name of a docs path's sidebar tab: "Get Started", "Server", "Usage". */
export function sectionName(path: string): string {
  return sectionLabels[getSection(path)] ?? "Get Started";
}

/**
 * Document title of a docs page. Sidebar titles stay short ("Overview",
 * "Setup", "Holds") because the tab names the package; browser tabs and
 * search results add it: "Holds – Usage".
 */
export function documentTitle(title: string, path: string): string {
  const label = sectionLabels[getSection(path)];
  return label ? `${title} – ${label}` : title;
}
