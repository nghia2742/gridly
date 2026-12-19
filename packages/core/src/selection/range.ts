import type { CellAddress, ColumnId, RowId } from "../types/identity.js";

/**
 * Stateless rectangular range calculations keyed by stable row and column IDs.
 *
 * These helpers never own selection state: the authoritative owner stays with
 * the verified table library's selection feature (see docs/TECH_STACK.md).
 * They only resolve corners and enumerate addresses for Gridly-owned
 * boundaries (clipboard paste bounds, undo/redo selection restore).
 */

/** Rectangular bounds over stable IDs resolved against current visual orders. */
export interface RangeBounds {
  minRowIndex: number;
  maxRowIndex: number;
  minColumnIndex: number;
  maxColumnIndex: number;
}

function indexOf(list: RowId[] | ColumnId[], id: string): number | undefined {
  const index = list.indexOf(id as never);
  return index === -1 ? undefined : index;
}

/**
 * Resolves the rectangular bounds between two corner cell addresses.
 *
 * Corners are stable IDs; positions come from the current visual orders, so
 * the same corner pair recomputes correctly after sorting or filtering.
 * Returns undefined when either corner is not present in the orders.
 */
export function rangeBounds(
  anchor: CellAddress,
  focus: CellAddress,
  rowOrder: RowId[],
  columnOrder: ColumnId[],
): RangeBounds | undefined {
  const anchorRow = indexOf(rowOrder, anchor.rowId);
  const focusRow = indexOf(rowOrder, focus.rowId);
  const anchorColumn = indexOf(columnOrder, anchor.columnId);
  const focusColumn = indexOf(columnOrder, focus.columnId);
  if (
    anchorRow === undefined ||
    focusRow === undefined ||
    anchorColumn === undefined ||
    focusColumn === undefined
  ) {
    return undefined;
  }
  return {
    minRowIndex: Math.min(anchorRow, focusRow),
    maxRowIndex: Math.max(anchorRow, focusRow),
    minColumnIndex: Math.min(anchorColumn, focusColumn),
    maxColumnIndex: Math.max(anchorColumn, focusColumn),
  };
}

/**
 * Enumerates every cell address inside the bounds, in row-major order.
 */
export function rangeAddresses(
  bounds: RangeBounds,
  rowOrder: RowId[],
  columnOrder: ColumnId[],
): CellAddress[] {
  const addresses: CellAddress[] = [];
  for (let row = bounds.minRowIndex; row <= bounds.maxRowIndex; row += 1) {
    const rowId = rowOrder[row];
    if (rowId === undefined) continue;
    for (let column = bounds.minColumnIndex; column <= bounds.maxColumnIndex; column += 1) {
      const columnId = columnOrder[column];
      if (columnId === undefined) continue;
      addresses.push({ rowId, columnId });
    }
  }
  return addresses;
}

/** Whether a cell address falls inside the bounds. */
export function rangeContains(
  bounds: RangeBounds,
  address: CellAddress,
  rowOrder: RowId[],
  columnOrder: ColumnId[],
): boolean {
  const row = indexOf(rowOrder, address.rowId);
  const column = indexOf(columnOrder, address.columnId);
  if (row === undefined || column === undefined) return false;
  return (
    row >= bounds.minRowIndex &&
    row <= bounds.maxRowIndex &&
    column >= bounds.minColumnIndex &&
    column <= bounds.maxColumnIndex
  );
}
