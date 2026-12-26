import { serializeCsv } from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import type { GridColumnMeta } from "../components/types.js";
import { normalizeOptions } from "../editing/options.js";

/**
 * How find and replace read the cells of a column as text: the label of a select option, else
 * the text copying the cell gives. The text must be one `prepareCellValue` can read back, because Replace edits
 * it. The only place that ties cell types to find. Returns a reader, so work per column is
 * done once.
 */
export function cellTextReader(column: GridColumnMeta): (value: unknown) => string {
  if (column.editor === "select" || column.editor === "multiselect") {
    const labels = new Map(
      normalizeOptions(column.options).map(({ value, label }) => [value as unknown, label]),
    );
    const read = (value: unknown) => labels.get(value) ?? plainText(value);
    // Quoted as in CSV where a label holds a comma, which is how the type reads it back.
    return (value) => (Array.isArray(value) ? serializeCsv([value.map(read)]) : read(value));
  }
  const { toText } = cellTypeOf(column);
  return column.editor === undefined && column.format === undefined
    ? plainText
    : (value) => (isOpaque(value) ? "" : toText(value, column));
}

/** An object without a text of its own shows something this cannot know. */
function isOpaque(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function plainText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null || isOpaque(value)) return "";
  return String(value);
}
