/** Document title of a docs page. The docs tree has no package tabs. */
export function documentTitle(title: string, _path: string): string {
  return title;
}

export function sectionName(_path: string): string {
  return "Docs";
}
