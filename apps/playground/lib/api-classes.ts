export interface ClassRow {
  names: string[];
  /** Markdown with `code` only. */
  purpose: string;
}

/** The "Semantic class names" table of docs/API.md, so that the API page cannot fall behind it. */
export function parseClassTable(markdown: string): ClassRow[] {
  const table = markdown.split("### Semantic class names")[1]?.split("\n###")[0] ?? "";
  return table
    .split("\n")
    .filter((line) => line.startsWith("| `gridly-"))
    .map((line) => {
      const [, names = "", purpose = ""] = line.split(" |").join("|").split("| ");
      return {
        names: Array.from(names.matchAll(/`([^`]+)`/g), (match) => match[1]!),
        // Section and ticket numbers mean something only inside docs/API.md.
        purpose: purpose
          .replace(/\s*\((?:section \d+|GRID-\d+|#\d+)\)/g, "")
          .replace(/\|$/, "")
          .trim(),
      };
    });
}
