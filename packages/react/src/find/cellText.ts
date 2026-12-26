import type { GridColumnMeta } from "../components/types.js";
import { normalizeOptions } from "../editing/options.js";

/**
 * How find and replace read the cells of a column as text: the label of a select option, else
 * the raw value. The text must be one `prepareCellValue` can read back, because Replace edits
 * it. The only place that ties cell types to find. Returns a reader, so work per column is
 * done once.
 */
export function cellTextReader(column: GridColumnMeta): (value: unknown) => string {
  if (column.editor === "select") {
    const labels = new Map(
      normalizeOptions(column.options).map(({ value, label }) => [value as unknown, label]),
    );
    return (value) => labels.get(value) ?? plainText(value);
  }
  return plainText;
}

function plainText(value: unknown): string {
  if (typeof value === "string") return value;
  // An object without a text of its own shows something this cannot know.
  if (value == null || (typeof value === "object" && !Array.isArray(value))) return "";
  return String(value);
}
