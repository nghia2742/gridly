import type { GridColumn } from "../types/column.js";
import type { RowId } from "../types/identity.js";
import type { GridRow } from "../types/row.js";
import type { RowPlacement, Transaction } from "../data/transaction.js";
import { applyTransaction, invertTransaction } from "../data/transaction.js";

/** Outcome of a history step: new rows plus the transaction that moved. */
export interface HistoryStep<TData> {
  rows: GridRow<TData>[];
  transaction: Transaction;
}

/**
 * Transaction-based undo/redo history.
 *
 * Committed changes are recorded as transactions carrying previous and next
 * values per cell, and the rows it inserted and deleted. Undo applies the
 * inverted transaction; redo reapplies the original forward. One transaction
 * undoes as one action, however many cells and rows it touches.
 */
export class TransactionHistory<TData> {
  private undoStack: Transaction[] = [];
  private redoStack: Transaction[] = [];
  private readonly limit: number;

  /** `limit` is the number of undo steps kept; the oldest are dropped. Default unlimited. */
  constructor({ limit = Infinity }: { limit?: number } = {}) {
    this.limit = limit;
  }

  /** Records a committed transaction. Clears the redo branch when called after an undo. */
  commit(transaction: Transaction): void {
    this.undoStack.push(transaction);
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  /**
   * Undoes the most recent transaction.
   *
   * Applies the inverted transaction immutably; on failure returns null and
   * leaves stacks and input untouched. The undone transaction moves to the
   * redo stack so redo reapplies it forward.
   */
  undo(rows: GridRow<TData>[], columns: GridColumn[]): HistoryStep<TData> | null {
    const transaction = this.undoStack.pop();
    if (transaction === undefined) return null;
    const inverted = invertTransaction(transaction);
    const result = applyTransaction(rows, inverted, columns);
    if (result.status !== "updated") {
      this.undoStack.push(transaction);
      return null;
    }
    this.redoStack.push(transaction);
    return { rows: result.rows, transaction };
  }

  /**
   * Redoes the last undone transaction by reapplying it forward.
   *
   * On failure returns null, restores the redo entry and leaves input untouched.
   */
  redo(rows: GridRow<TData>[], columns: GridColumn[]): HistoryStep<TData> | null {
    const transaction = this.redoStack.pop();
    if (transaction === undefined) return null;
    const result = applyTransaction(rows, transaction, columns);
    if (result.status !== "updated") {
      this.redoStack.push(transaction);
      return null;
    }
    this.undoStack.push(transaction);
    return { rows: result.rows, transaction };
  }

  /**
   * Moves the next undo or redo entry to the other side, for a caller that applies it
   * itself, as `replayData` does.
   */
  move(direction: "undo" | "redo"): Transaction | undefined {
    const [from, to] =
      direction === "undo" ? [this.undoStack, this.redoStack] : [this.redoStack, this.undoStack];
    const transaction = from.pop();
    if (transaction !== undefined) to.push(transaction);
    return transaction;
  }

  /** The transaction the next undo or redo would apply, without applying it. */
  peek(direction: "undo" | "redo"): Transaction | undefined {
    return (direction === "undo" ? this.undoStack : this.redoStack).at(-1);
  }

  /** Drops the next undo or redo entry without applying it. */
  discard(direction: "undo" | "redo"): void {
    (direction === "undo" ? this.undoStack : this.redoStack).pop();
  }

  /**
   * Gives rows new IDs in every entry, for example when a server replaced
   * temporary ones, so the entries still find their rows. `rename` writes the
   * new ID into the row data an entry holds.
   */
  renameRows(ids: ReadonlyMap<RowId, RowId>, rename: (data: TData, rowId: RowId) => TData): void {
    if (ids.size === 0) return;
    const idOf = <T extends RowId | null>(id: T) => (id === null ? id : (ids.get(id) ?? id)) as T;
    const place = (row: RowPlacement): RowPlacement => {
      const rowId = ids.get(row.rowId);
      return {
        ...row,
        ...(rowId === undefined ? {} : { rowId, data: rename(row.data as TData, rowId) }),
        previousId: idOf(row.previousId),
        nextId: idOf(row.nextId),
      };
    };
    const rewrite = (transaction: Transaction): Transaction => {
      const { changes, insertedRows, deletedRows } = transaction;
      return {
        ...transaction,
        changes: changes.map((change) => ({
          ...change,
          address: { ...change.address, rowId: idOf(change.address.rowId) },
        })),
        ...(insertedRows === undefined ? {} : { insertedRows: insertedRows.map(place) }),
        ...(deletedRows === undefined ? {} : { deletedRows: deletedRows.map(place) }),
      };
    };
    this.undoStack = this.undoStack.map(rewrite);
    this.redoStack = this.redoStack.map(rewrite);
  }

  /** Depth of recorded undoable transactions (diagnostics/testing). */
  undoDepth(): number {
    return this.undoStack.length;
  }

  /** Depth of available redo transactions (diagnostics/testing). */
  redoDepth(): number {
    return this.redoStack.length;
  }
}
