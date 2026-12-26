import type { CellAddress } from "@niano/gridly-core";
import type { RowView } from "../rowModel/view.js";

/**
 * Active-cell focus algebra for the Gridly React interaction layer.
 *
 * Focus is owned here (docs/ARCHITECTURE.md): it is tracked by stable
 * `{ rowId, columnId }` identity and never by a persistent row index. The
 * module contains no selection or editing state: a focused cell is not
 * necessarily selected, and a selected cell is not necessarily focused.
 */

/** Four-way focus movement. */
export type FocusDirection = "up" | "down" | "left" | "right";

/** Visible orders used to translate between identity and visual positions. */
export interface FocusOrders {
  /** Visible rows in display order (after sorting/filtering). */
  rows: Pick<RowView, "count" | "idAt" | "positionOf">;
  /** Visible column ids in display order (after hiding/reordering). */
  columnIds: string[];
}

function positions(
  active: CellAddress,
  orders: FocusOrders,
): { rowIndex: number; columnIndex: number } | null {
  const rowIndex = orders.rows.positionOf(active.rowId);
  const columnIndex = orders.columnIds.indexOf(active.columnId);
  if (rowIndex === -1 || columnIndex === -1) return null;
  return { rowIndex, columnIndex };
}

/**
 * Whether the active cell is still visible in the current orders.
 *
 * Sorting reorders rows but keeps identities visible, so focus survives a sort
 * pinned to the same row and column ids. Filtering or removing the row (or
 * hiding the column) makes the cell invisible and focus is lost.
 */
export function focusIsVisible(active: CellAddress, orders: FocusOrders): boolean {
  return positions(active, orders) !== null;
}

/**
 * Moves focus one visible step in a direction, preserving identity.
 *
 * Positions come from the current visible orders; the result is converted
 * back to stable ids, so the same movement recomputes correctly after rows
 * are sorted or filtered. Movement clamps at the grid edges (no wrap).
 * Returns null when the active cell is not visible.
 */
export function moveFocus(
  active: CellAddress,
  direction: FocusDirection,
  orders: FocusOrders,
): CellAddress | null {
  const current = positions(active, orders);
  if (!current) return null;
  let nextRow = current.rowIndex;
  let nextColumn = current.columnIndex;
  if (direction === "up") nextRow = Math.max(0, current.rowIndex - 1);
  if (direction === "down") nextRow = Math.min(orders.rows.count - 1, current.rowIndex + 1);
  if (direction === "left") nextColumn = Math.max(0, current.columnIndex - 1);
  if (direction === "right")
    nextColumn = Math.min(orders.columnIds.length - 1, current.columnIndex + 1);
  const rowId = orders.rows.idAt(nextRow);
  const columnId = orders.columnIds[nextColumn];
  if (rowId === undefined || columnId === undefined) return null;
  return { rowId, columnId };
}

/**
 * The cell after this one in reading order, or before it with `back`: along the row,
 * then on to the next one. Null past the first or last cell, and when the active cell
 * is not visible.
 */
export function stepFocus(
  active: CellAddress,
  back: boolean,
  orders: FocusOrders,
): CellAddress | null {
  const current = positions(active, orders);
  if (!current) return null;
  const width = orders.columnIds.length;
  const next = current.rowIndex * width + current.columnIndex + (back ? -1 : 1);
  const rowId = orders.rows.idAt(Math.floor(next / width));
  const columnId = orders.columnIds[((next % width) + width) % width];
  if (rowId === undefined || columnId === undefined) return null;
  return { rowId, columnId };
}

/** Movement further than one cell. `page` is the number of rows a page holds. */
export type FocusJump =
  | "row-start"
  | "row-end"
  | "column-start"
  | "column-end"
  | "grid-start"
  | "grid-end"
  | "page-up"
  | "page-down";

/** Moves focus to an edge of the grid or by a page. Null when the active cell is not visible. */
export function jumpFocus(
  active: CellAddress,
  jump: FocusJump,
  orders: FocusOrders,
  page: number,
): CellAddress | null {
  const current = positions(active, orders);
  if (!current) return null;
  const lastRow = orders.rows.count - 1;
  const lastColumn = orders.columnIds.length - 1;
  let { rowIndex, columnIndex } = current;
  if (jump === "row-start" || jump === "grid-start") columnIndex = 0;
  if (jump === "row-end" || jump === "grid-end") columnIndex = lastColumn;
  if (jump === "column-start" || jump === "grid-start") rowIndex = 0;
  if (jump === "column-end" || jump === "grid-end") rowIndex = lastRow;
  if (jump === "page-up") rowIndex = Math.max(0, rowIndex - page);
  if (jump === "page-down") rowIndex = Math.min(lastRow, rowIndex + page);
  const rowId = orders.rows.idAt(rowIndex);
  const columnId = orders.columnIds[columnIndex];
  if (rowId === undefined || columnId === undefined) return null;
  return { rowId, columnId };
}
