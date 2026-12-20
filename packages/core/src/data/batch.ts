import type { ColumnId, RowId } from "../types/identity.js";
import { isValidColumnId, isValidRowId } from "../types/identity.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { updateCells } from "./update.js";
import type { CellChange, Transaction } from "./transaction.js";

/** One requested cell edit inside a batch. */
export interface BatchCellEdit {
  rowId: RowId;
  columnId: ColumnId;
  value: unknown;
}

/** Why a single batch edit was rejected, in batch order. */
export interface BatchEditError {
  index: number;
  reason: "invalid-address" | "unknown-row" | "unknown-column";
}

/** Outcome of a rejected batch. No cell is written. */
export interface RejectedBatch {
  status: "rejected";
  errors: BatchEditError[];
}

/** Outcome of an applied batch: new rows plus its history unit. */
export interface AppliedBatch<TData> {
  status: "applied";
  rows: GridRow<TData>[];
  transaction: Transaction;
}

/** Predictable result of a batch update. */
export type BatchResult<TData> = AppliedBatch<TData> | RejectedBatch;

function validateEdit(
  edit: BatchCellEdit,
  rowIds: Set<RowId>,
  columnIds: Set<ColumnId>,
  index: number,
): BatchEditError | undefined {
  if (!isValidRowId(edit.rowId) || !isValidColumnId(edit.columnId)) {
    return { index, reason: "invalid-address" };
  }
  if (!rowIds.has(edit.rowId)) return { index, reason: "unknown-row" };
  if (!columnIds.has(edit.columnId)) return { index, reason: "unknown-column" };
  return undefined;
}

/**
 * Applies a batch of cell edits atomically.
 *
 * Every edit is validated first; any invalid edit rejects the whole batch and
 * nothing is written. Valid batches apply edits in order; duplicate cell
 * addresses collapse to last-wins in the resulting transaction (first previous,
 * final next).
 *
 * The returned transaction is the history unit: applying its inverse reverses
 * the entire batch with one undo.
 */
export function applyBatch<TData>(
  rows: GridRow<TData>[],
  edits: BatchCellEdit[],
  columns: GridColumn[],
): BatchResult<TData> {
  const rowIds = new Set(rows.map((row) => row.id));
  const columnIds = new Set(columns.map((column) => column.id));
  const errors: BatchEditError[] = [];
  for (let index = 0; index < edits.length; index += 1) {
    const error = validateEdit(edits[index]!, rowIds, columnIds, index);
    if (error) errors.push(error);
  }
  if (errors.length > 0) {
    return { status: "rejected", errors };
  }

  const writes = edits.map(({ rowId, columnId, value }) => ({
    address: { rowId, columnId },
    value,
  }));
  const result = updateCells(rows, writes, columns);
  if (result.status !== "updated") {
    return { status: "rejected", errors: [{ index: result.index, reason: result.reason }] };
  }
  const changesByAddress = new Map<string, CellChange>();
  writes.forEach(({ address, value }, index) => {
    const key = `${address.rowId}\u0000${address.columnId}`;
    const existing = changesByAddress.get(key);
    changesByAddress.set(key, {
      address,
      previous: existing === undefined ? result.previous[index] : existing.previous,
      next: value,
    });
  });

  const changes = [...changesByAddress.values()];
  return { status: "applied", rows: result.rows, transaction: { changes } };
}
