import type { GridColumnMeta } from "../components/types.js";

/** Whether a column can be edited in at least some rows. */
export function isEditableColumn(column: GridColumnMeta | undefined): boolean {
  return column?.editable === true || typeof column?.editable === "function";
}

/**
 * Whether one cell can be edited. Every edit made in the grid (editor, paste,
 * cut, clear, fill) asks here, so a locked cell stays as it is in all of them.
 */
export function isCellEditable(column: GridColumnMeta | undefined, row: unknown): boolean {
  if (typeof column?.editable !== "function") return column?.editable === true;
  return (column.editable as (row: unknown) => boolean)(row) === true;
}
