import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import type { Transaction } from "../data/transaction.js";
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
 * values per cell. Undo applies the inverted transaction; redo reapplies the
 * original forward. One multi-cell transaction undoes as one action.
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

  /** The transaction the next undo or redo would apply, without applying it. */
  peek(direction: "undo" | "redo"): Transaction | undefined {
    return (direction === "undo" ? this.undoStack : this.redoStack).at(-1);
  }

  /** Drops the next undo or redo entry without applying it. */
  discard(direction: "undo" | "redo"): void {
    (direction === "undo" ? this.undoStack : this.redoStack).pop();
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
