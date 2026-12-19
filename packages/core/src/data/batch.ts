import type { CellAddress, ColumnId, RowId } from "../types/identity.js";
import { isValidColumnId, isValidRowId } from "../types/identity.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { updateCell } from "./update.js";
import type { UpdateResult } from "./update.js";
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

function fieldOf(columns: GridColumn[], columnId: ColumnId): string | undefined {
  const column = columns.find((column) => column.id === columnId);
  if (!column) return undefined;
  return column.accessorKey ?? column.id;
}

function validateEdit(
  edit: BatchCellEdit,
  rows: GridRow<unknown>[],
  columns: GridColumn[],
  index: number,
): BatchEditError | undefined {
  if (!isValidRowId(edit.rowId) || !isValidColumnId(edit.columnId)) {
    return { index, reason: "invalid-address" };
  }
  const rowExists = rows.some((row) => row.id === edit.rowId);
  if (!rowExists) return { index, reason: "unknown-row" };
  const columnExists = columns.some((column) => column.id === edit.columnId);
  if (!columnExists) return { index, reason: "unknown-column" };
  return undefined;
}

function cellValueAt<TData>(
  rows: GridRow<TData>[],
  address: CellAddress,
  columns: GridColumn[],
): unknown {
  const row = rows.find((row) => row.id === address.rowId);
  if (!row) return undefined;
  const field = fieldOf(columns, address.columnId);
  if (field === undefined) return undefined;
  const record = row.data as Record<string, unknown>;
  return record[field];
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
  const errors: BatchEditError[] = [];
  for (let index = 0; index < edits.length; index += 1) {
    const error = validateEdit(edits[index]!, rows as GridRow<unknown>[], columns, index);
    if (error) errors.push(error);
  }
  if (errors.length > 0) {
    return { status: "rejected", errors };
  }

  let current = rows;
  const changesByAddress = new Map<string, CellChange>();
  for (let index = 0; index < edits.length; index += 1) {
    const edit = edits[index]!;
    const address: CellAddress = { rowId: edit.rowId, columnId: edit.columnId };
    const previous = cellValueAt(current, address, columns);
    const result: UpdateResult<TData> = updateCell(current, address, edit.value, columns);
    if (result.status !== "updated") {
      return {
        status: "rejected",
        errors: [{ index, reason: result.reason as BatchEditError["reason"] }],
      };
    }
    current = result.rows;
    const key = `${address.rowId}\u0000${address.columnId}`;
    const existing = changesByAddress.get(key);
    changesByAddress.set(key, {
      address,
      previous: existing === undefined ? previous : existing.previous,
      next: edit.value,
    });
  }

  const changes = [...changesByAddress.values()];
  return { status: "applied", rows: current, transaction: { changes } };
}
