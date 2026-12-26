import { applyDataTransaction, type DataResult, type RowLookup } from "../data/dataEdits.js";
import { invertTransaction, type RowPlacement, type Transaction } from "../data/transaction.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import type { HistoryStep, TransactionHistory } from "./history.js";

export type HistoryDirection = "undo" | "redo";

/** Outcome of replaying history against rows the consumer may have changed. */
export type ReplayResult<TData> =
  | ({ status: "applied" } & HistoryStep<TData>)
  /** Nothing to undo or redo. */
  | { status: "empty" }
  /** The data changed since the edit; that entry was dropped and nothing written. */
  | { status: "conflict" };

/** Same fields with the same values; a field that is missing counts as undefined. */
function sameData(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  return (
    Object.keys(left).every((key) => Object.is(left[key], right[key])) &&
    Object.keys(right).every((key) => key in left || right[key] === undefined)
  );
}

/**
 * Compares a transaction with the current rows. "done" means every cell and
 * row already is what this step would make it, which is what an edit the
 * consumer rejected looks like. Any value the transaction does not know is a
 * conflict, because writing over it would lose somebody else's change.
 *
 * Rows are inserted and deleted together or not at all, so rows of which only
 * some are there have been changed by somebody else: a conflict.
 */
function compare(
  transaction: Transaction,
  direction: HistoryDirection,
  /** The row with the ID, if there is one; `hint` is where it may be. */
  rowOf: (rowId: string, hint?: number) => { data: unknown } | undefined,
  columns: Map<string, GridColumn>,
): "ready" | "done" | "conflict" {
  let cellsReady = false;
  for (const { address, previous, next } of transaction.changes) {
    const row = rowOf(address.rowId);
    const column = columns.get(address.columnId);
    if (row === undefined || column === undefined) return "conflict";
    const equals = column.equals ?? Object.is;
    const current = (row.data as Record<string, unknown>)[column.accessorKey ?? column.id];
    const [expected, target] = direction === "undo" ? [next, previous] : [previous, next];
    if (equals(current, expected)) cellsReady = true;
    else if (!equals(current, target)) return "conflict";
  }

  const { insertedRows = [], deletedRows = [] } = transaction;
  if (insertedRows.length === 0 && deletedRows.length === 0) return cellsReady ? "ready" : "done";
  const leaving = direction === "undo" ? insertedRows : deletedRows;
  const arriving = new Map(
    (direction === "undo" ? deletedRows : insertedRows).map((row) => [row.rowId, row]),
  );
  let ready = 0;
  let done = 0;
  const check = (expected: RowPlacement | undefined, target: RowPlacement | undefined) => {
    const { rowId, index } = (expected ?? target)!;
    const current = rowOf(rowId, index);
    const matches = (row: RowPlacement | undefined) =>
      row === undefined ? current === undefined : current && sameData(current.data, row.data);
    if (matches(expected)) ready += 1;
    else if (matches(target)) done += 1;
    else return false;
    return true;
  };
  for (const row of leaving) {
    if (!check(row, arriving.get(row.rowId))) return "conflict";
    arriving.delete(row.rowId);
  }
  for (const row of arriving.values()) if (!check(undefined, row)) return "conflict";
  if (done === 0) return "ready";
  return ready > 0 || cellsReady ? "conflict" : "done";
}

/**
 * Undoes or redoes one step on data that is owned by the consumer.
 *
 * The consumer can reject an edit or replace its data at any time, so every
 * entry is checked against the current rows first. Entries with no effect are
 * skipped; a conflicting entry is dropped without writing, and older entries
 * stay available.
 */
export function replayHistory<TData>(
  history: TransactionHistory<TData>,
  direction: HistoryDirection,
  rows: GridRow<TData>[],
  columns: GridColumn[],
): ReplayResult<TData> {
  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  for (;;) {
    const transaction = history.peek(direction);
    if (transaction === undefined) return { status: "empty" };
    const state = compare(transaction, direction, (id) => rowsById.get(id), columnsById);
    if (state === "ready") {
      const step = direction === "undo" ? history.undo(rows, columns) : history.redo(rows, columns);
      if (step !== null) return { status: "applied", ...step };
    }
    history.discard(direction);
    if (state !== "done") return { status: "conflict" };
  }
}

/** Outcome of `replayData`. */
export type ReplayDataResult<TData> =
  Extract<DataResult<TData>, { status: "applied" }> | { status: "empty" } | { status: "conflict" };

/**
 * `replayHistory` for plain rows. A step of cell edits costs one copy of the array and the
 * edited rows.
 */
export function replayData<TData>(
  history: TransactionHistory<TData>,
  direction: HistoryDirection,
  rows: RowLookup<TData>,
  columns: GridColumn[],
): ReplayDataResult<TData> {
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const rowOf = (id: string, hint?: number) => {
    const index = rows.indexOf(id, hint);
    return index === -1 ? undefined : { data: rows.data[index] };
  };
  for (;;) {
    const transaction = history.peek(direction);
    if (transaction === undefined) return { status: "empty" };
    const state = compare(transaction, direction, rowOf, columnsById);
    if (state === "ready") {
      const applied = applyDataTransaction(
        rows,
        direction === "undo" ? invertTransaction(transaction) : transaction,
        columns,
      );
      if (applied.status === "applied") {
        history.move(direction);
        return { ...applied, transaction };
      }
    }
    history.discard(direction);
    if (state !== "done") return { status: "conflict" };
  }
}
