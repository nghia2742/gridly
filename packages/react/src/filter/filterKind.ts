import { valueKindOf } from "../cellTypes/index.js";
import type { GridColumnMeta } from "../components/types.js";
import type { GridFilterKind } from "./types.js";

/**
 * Which filter a column gets: the one it states, else the one for its editor, else the one for
 * `sample`, the first value found in the column. The only place that ties cell types to filters.
 */
export function filterKind(column: GridColumnMeta, sample: unknown): GridFilterKind {
  if (column.filterKind !== undefined) return column.filterKind;
  if (column.filterChoices !== undefined) return "choice";
  // Booleans without an editor get the checklist too, although they edit as text.
  if (column.editor === undefined && typeof sample === "boolean") return "choice";
  const kind = valueKindOf(column, sample);
  if (kind === "list" || kind === "boolean") return "choice";
  return kind === "datetime" ? "date" : kind;
}
