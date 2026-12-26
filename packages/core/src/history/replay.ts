import type { Transaction } from "../data/transaction.js";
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

/**
 * Compares a transaction with the current rows. "done" means every cell
 * already holds the value this step would write, which is what an edit the
 * consumer rejected looks like. Any value the transaction does not know is a
 * conflict, because writing over it would lose somebody else's change.
 */
function compare<TData>(
  transaction: Transaction,
  direction: HistoryDirection,
  rowsById: Map<string, GridRow<TData>>,
  columns: Map<string, GridColumn>,
): "ready" | "done" | "conflict" {
  let ready = false;
  for (const { address, previous, next } of transaction.changes) {
    const row = rowsById.get(address.rowId);
    const column = columns.get(address.columnId);
    if (row === undefined || column === undefined) return "conflict";
    const equals = column.equals ?? Object.is;
    const current = (row.data as Record<string, unknown>)[column.accessorKey ?? column.id];
    const [expected, target] = direction === "undo" ? [next, previous] : [previous, next];
    if (equals(current, expected)) ready = true;
    else if (!equals(current, target)) return "conflict";
  }
  return ready ? "ready" : "done";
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
    const state = compare(transaction, direction, rowsById, columnsById);
    if (state === "ready") {
      const step = direction === "undo" ? history.undo(rows, columns) : history.redo(rows, columns);
      if (step !== null) return { status: "applied", ...step };
    }
    history.discard(direction);
    if (state !== "done") return { status: "conflict" };
  }
}
