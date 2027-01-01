/**
 * Spreadsheets copy a merged cell as its value in the first place and nothing in the others; the
 * HTML beside the text says which places one cell covers.
 */
export function fillMerged(
  matrix: string[][],
  html: string,
): { matrix: string[][]; filled: number } {
  const unchanged = { matrix, filled: 0 };
  // Most blocks have no merged cell, and then the HTML need not be read at all.
  if (!/(?:row|col)span=["']?(?!1\b)\d/i.test(html)) return unchanged;
  const table = new DOMParser().parseFromString(html, "text/html").querySelector("table");
  if (table === null || table.rows.length !== matrix.length) return unchanged;
  const result = matrix.map((row) => [...row]);
  const taken = matrix.map(() => new Set<number>());
  let filled = 0;
  for (let row = 0; row < table.rows.length; row += 1) {
    let column = 0;
    for (const cell of table.rows[row]!.cells) {
      while (taken[row]!.has(column)) column += 1;
      const down = Math.min(cell.rowSpan || 1, matrix.length - row);
      // Excel writes a long text that runs over empty cells as a span too; those cells are empty.
      const overflow = /mso-ignore:\s*colspan/i.test(cell.getAttribute("style") ?? "");
      for (let i = 0; i < down; i += 1) {
        for (let j = 0; j < cell.colSpan; j += 1) {
          taken[row + i]!.add(column + j);
          if (i === 0 && j === 0) continue;
          // Text where the HTML says there is no cell: the two do not describe the same block.
          if (matrix[row + i]![column + j] !== "") return unchanged;
          const text = matrix[row]![column]!;
          if (text === "" || (overflow && j > 0)) continue;
          result[row + i]![column + j] = text;
          filled += 1;
        }
      }
      column += cell.colSpan;
    }
  }
  const width = matrix[0]!.length;
  return taken.every((places) => places.size === width) ? { matrix: result, filled } : unchanged;
}
