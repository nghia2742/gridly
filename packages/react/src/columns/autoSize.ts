import { isValidElement, type ReactNode } from "react";

/** Rows whose text is looked at; with more, they are taken evenly from the whole table. */
const MAX_ROWS = 10_000;

/** Longest texts that are laid out to find the widest. */
const MAX_TEXTS = 50;

/** The text in what a cell shows. A component of the consumer hides its own. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** The longest texts of a column, also of rows that are not mounted. */
export function longestTexts(rowCount: number, contentOf: (index: number) => ReactNode): string[] {
  const step = Math.max(1, rowCount / MAX_ROWS);
  const texts = new Set<string>();
  for (let position = 0; position < rowCount; position += step) {
    texts.add(textOf(contentOf(Math.floor(position))));
  }
  // The widest text need not have the most characters, but it is among the longest.
  return [...texts].sort((a, b) => b.length - a.length).slice(0, MAX_TEXTS);
}

/**
 * The width that shows the header, the mounted cells and the texts in full, or
 * null without layout. The browser lays out copies in a hidden table inside the
 * grid, so fonts, spacing and custom content count as they are on screen.
 */
export function contentWidth(
  container: HTMLElement,
  cells: readonly HTMLElement[],
  texts: readonly string[],
): number | null {
  const doc = container.ownerDocument;
  const table = doc.createElement("table");
  table.className = "gridly-table";
  table.setAttribute("aria-hidden", "true");
  Object.assign(table.style, {
    position: "absolute",
    top: "0",
    left: "0",
    visibility: "hidden",
    tableLayout: "auto",
    width: "max-content",
    minWidth: "0",
  });
  const add = (cell: HTMLElement) => {
    // Sticky offsets and heights have no place here.
    cell.removeAttribute("style");
    cell.style.whiteSpace = "nowrap";
    table.insertRow().appendChild(cell);
  };
  for (const cell of cells) add(cell.cloneNode(true) as HTMLElement);
  for (const text of texts) {
    const cell = doc.createElement("td");
    cell.className = "gridly-cell";
    cell.textContent = text;
    add(cell);
  }
  container.appendChild(table);
  const { width } = table.getBoundingClientRect();
  table.remove();
  // The copies are the last cell of their row, which has no border on the right.
  return width > 0 ? Math.ceil(width) + 1 : null;
}
