import type { CellAddress, ColumnId, RowId } from "../types/identity.js";
import { isValidColumnId, isValidRowId } from "../types/identity.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";

/** Reason a data update was rejected. */
export type UpdateRejectReason =
  | "unknown-row"
  | "unknown-column"
  | "invalid-address"
  /** A transaction inserts a row whose ID is already in the data. */
  | "duplicate-row";

/** Outcome of a rejected update. Input data is never touched. */
export interface RejectedUpdate {
  status: "rejected";
  reason: UpdateRejectReason;
}

/** Outcome of a successful update: the new immutable rows. */
export interface UpdatedRows<TData> {
  status: "updated";
  rows: GridRow<TData>[];
}

/** Predictable result of a data update operation. */
export type UpdateResult<TData> = UpdatedRows<TData> | RejectedUpdate;

function findRow<TData>(rows: GridRow<TData>[], rowId: RowId): GridRow<TData> | undefined {
  return rows.find((row) => row.id === rowId);
}

function fieldOf(
  columns: GridColumn[] | undefined,
  columnId: ColumnId,
): { found: true; field: string } | { found: false } {
  const column = columns?.find((column) => column.id === columnId);
  if (!column) return { found: false };
  const field = column.accessorKey ?? column.id;
  return { found: true, field };
}

/**
 * Immutable single-cell update identified by stable row and column IDs.
 *
 * Resolves the target field through the column's `accessorKey`, falling back
 * to the column ID. Returns new rows without mutating consumer-owned input;
 * on rejection the input rows are returned untouched inside the rejected
 * result semantics (no partial write).
 */
export function updateCell<TData>(
  rows: GridRow<TData>[],
  address: CellAddress,
  value: unknown,
  columns?: GridColumn[],
): UpdateResult<TData> {
  if (!isValidRowId(address.rowId) || !isValidColumnId(address.columnId)) {
    return { status: "rejected", reason: "invalid-address" };
  }
  const row = findRow(rows, address.rowId);
  if (!row) {
    return { status: "rejected", reason: "unknown-row" };
  }
  const resolved = fieldOf(columns, address.columnId);
  if (!resolved.found) {
    return { status: "rejected", reason: "unknown-column" };
  }
  const field = resolved.field;
  const nextRows = rows.map((current) => {
    if (current.id !== address.rowId) return current;
    const nextData = { ...(current.data as object) } as Record<string, unknown>;
    nextData[field] = value;
    return { id: current.id, data: nextData as unknown as TData };
  });
  return { status: "updated", rows: nextRows };
}

/** One cell write inside `updateCells`. */
export interface CellWrite {
  address: CellAddress;
  value: unknown;
}

/**
 * Immutable update of many cells in one pass.
 *
 * Applies writes in order and stops without a result at the first invalid one.
 * Each edited row is copied once and all other rows keep their identity, so the
 * cost grows with rows + writes, not rows × writes. `previous` holds the value
 * each write replaced, in write order.
 */
export function updateCells<TData>(
  rows: GridRow<TData>[],
  writes: CellWrite[],
  columns: GridColumn[],
):
  | (UpdatedRows<TData> & { previous: unknown[] })
  | {
      status: "rejected";
      reason: Exclude<UpdateRejectReason, "duplicate-row">;
      /** Index of the rejected write. */
      index: number;
    } {
  const indexById = new Map<RowId, number>();
  rows.forEach((row, index) => {
    if (!indexById.has(row.id)) indexById.set(row.id, index);
  });
  const fields = new Map(columns.map((column) => [column.id, column.accessorKey ?? column.id]));
  const nextRows = [...rows];
  const copies = new Map<number, Record<string, unknown>>();
  const previous: unknown[] = [];
  for (let index = 0; index < writes.length; index += 1) {
    const { address, value } = writes[index]!;
    if (!isValidRowId(address.rowId) || !isValidColumnId(address.columnId)) {
      return { status: "rejected", reason: "invalid-address", index };
    }
    const rowIndex = indexById.get(address.rowId);
    if (rowIndex === undefined) return { status: "rejected", reason: "unknown-row", index };
    const field = fields.get(address.columnId);
    if (field === undefined) return { status: "rejected", reason: "unknown-column", index };
    let copy = copies.get(rowIndex);
    if (copy === undefined) {
      copy = { ...(rows[rowIndex]!.data as object) };
      copies.set(rowIndex, copy);
      nextRows[rowIndex] = { id: address.rowId, data: copy as TData };
    }
    previous.push(copy[field]);
    copy[field] = value;
  }
  return { status: "updated", rows: nextRows, previous };
}

/**
 * Immutable row-level replace identified by stable row ID.
 *
 * Replaces the row's consumer data with `data`. Returns new rows without
 * mutating consumer-owned input; unknown row IDs reject explicitly.
 */
export function updateRowData<TData>(
  rows: GridRow<TData>[],
  rowId: RowId,
  data: TData,
): UpdateResult<TData> {
  const row = findRow(rows, rowId);
  if (!row) {
    return { status: "rejected", reason: "unknown-row" };
  }
  const nextRows = rows.map((current) =>
    current.id === rowId ? { id: current.id, data: { ...(data as object) } as TData } : current,
  );
  return { status: "updated", rows: nextRows };
}

/**
 * Immutable row-level field patch identified by stable row ID.
 *
 * Only top-level fields listed in `patch` are replaced. Nested structures are
 * shared by reference; Gridly never mutates them in place.
 */
export function updateRowFields<TData>(
  rows: GridRow<TData>[],
  rowId: RowId,
  patch: Partial<TData>,
): UpdateResult<TData> {
  const row = findRow(rows, rowId);
  if (!row) {
    return { status: "rejected", reason: "unknown-row" };
  }
  const nextRows = rows.map((current) => {
    if (current.id !== rowId) return current;
    const nextData = { ...(current.data as object), ...patch } as TData;
    return { id: current.id, data: nextData };
  });
  return { status: "updated", rows: nextRows };
}
