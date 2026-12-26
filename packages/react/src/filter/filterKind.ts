import type { GridColumnMeta } from "../components/types.js";
import type { GridFilterKind } from "./types.js";

/**
 * Which filter a column gets: the one it states, else the one for its editor, else the one for
 * `sample`, the first value found in the column. The only place that ties cell types to filters.
 */
export function filterKind(column: GridColumnMeta, sample: unknown): GridFilterKind {
  if (column.filterKind !== undefined) return column.filterKind;
  // A string, because the `date` editor is added separately.
  const editor: string | undefined = column.editor;
  if (editor === "select" || editor === "checkbox") return "choice";
  if (editor === "number" || editor === "date" || editor === "text") return editor;
  if (typeof sample === "number") return "number";
  return typeof sample === "boolean" ? "choice" : "text";
}
