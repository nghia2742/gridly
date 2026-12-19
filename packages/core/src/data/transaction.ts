import type { CellAddress } from "../types/identity.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { updateCell } from "./update.js";
import type { UpdateResult } from "./update.js";

/**
 * One cell's value change inside a transaction.
 *
 * Carries stable identifiers plus previous and next values so a transaction
 * can be applied forward and reversed without re-reading grid state.
 */
export interface CellChange {
  address: CellAddress;
  previous: unknown;
  next: unknown;
}

/**
 * A history unit: one logical operation, possibly touching many cells.
 *
 * A multi-cell paste is one transaction so a single undo reverses the entire
 * paste. Changes are collapsed per cell address: duplicates in the source
 * batch collapse to the first previous and final next value.
 */
export interface Transaction {
  /** Optional stable identifier supplied by the caller (for example a history id). */
  id?: string;
  changes: CellChange[];
}

/** Swaps previous and next on every change, producing the reverse transaction. */
export function invertTransaction(transaction: Transaction): Transaction {
  return {
    ...(transaction.id === undefined ? {} : { id: transaction.id }),
    changes: transaction.changes.map((change) => ({
      address: change.address,
      previous: change.next,
      next: change.previous,
    })),
  };
}

/**
 * Applies a transaction's changes forward, immutably.
 *
 * Changes apply in array order; any invalid change rejects the whole
 * application without writing. Used both for replaying a recorded operation
 * and for undo via `invertTransaction`.
 */
export function applyTransaction<TData>(
  rows: GridRow<TData>[],
  transaction: Transaction,
  columns: GridColumn[],
): UpdateResult<TData> {
  let current = rows;
  for (const change of transaction.changes) {
    const result = updateCell(current, change.address, change.next, columns);
    if (result.status !== "updated") {
      return result;
    }
    current = result.rows;
  }
  return { status: "updated", rows: current };
}
