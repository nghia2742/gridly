import type { RowId } from "../types/identity.js";
import { isValidRowId } from "../types/identity.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { applyBatch, type BatchCellEdit } from "./batch.js";
import { rowPlacements, type Transaction } from "./transaction.js";

/** Rows to add, in order, all at one place. */
export interface RowInsertion<TData> {
  rows: GridRow<TData>[];
  /** Row they go directly before or after. Left out: at the end. */
  at?: { before: RowId } | { after: RowId } | undefined;
}

/** Cell edits, new rows and deleted rows that belong to one operation. */
export interface GridEdits<TData> {
  /** Edits of rows that exist before and after; a new row carries its data in `insert`. */
  cells?: BatchCellEdit[] | undefined;
  insert?: RowInsertion<TData> | undefined;
  /** IDs of the rows to delete. */
  remove?: readonly RowId[] | undefined;
}

export type EditsRejectReason =
  | "invalid-address"
  | "unknown-row"
  | "unknown-column"
  /** A new row has an ID that is in the data already, or that another new row has. */
  | "duplicate-row";

export type EditsResult<TData> =
  | { status: "applied"; rows: GridRow<TData>[]; transaction: Transaction }
  | { status: "rejected"; reason: EditsRejectReason };

/**
 * Applies cell edits, insertions and deletions as one operation: all of it or
 * nothing. The returned transaction is one history unit, so a single undo
 * takes everything back.
 */
export function applyEdits<TData>(
  rows: GridRow<TData>[],
  { cells = [], insert, remove = [] }: GridEdits<TData>,
  columns: GridColumn[],
): EditsResult<TData> {
  const existing = new Set(rows.map((row) => row.id));
  const removed = new Set(remove);
  for (const id of removed) {
    if (!existing.has(id)) return { status: "rejected", reason: "unknown-row" };
  }
  if (cells.some((edit) => removed.has(edit.rowId))) {
    return { status: "rejected", reason: "unknown-row" };
  }
  const edited = applyBatch(rows, cells, columns);
  if (edited.status !== "applied") {
    return { status: "rejected", reason: edited.errors[0]?.reason ?? "invalid-address" };
  }
  const added = insert?.rows ?? [];
  if (added.length === 0 && removed.size === 0) return edited;

  const addedIds = new Set<RowId>();
  for (const { id } of added) {
    if (!isValidRowId(id)) return { status: "rejected", reason: "invalid-address" };
    if (existing.has(id) || addedIds.has(id)) {
      return { status: "rejected", reason: "duplicate-row" };
    }
    addedIds.add(id);
  }
  let position = edited.rows.length;
  if (insert?.at !== undefined) {
    const at = insert.at;
    const target = "before" in at ? at.before : at.after;
    position = edited.rows.findIndex((row) => row.id === target);
    if (position === -1) return { status: "rejected", reason: "unknown-row" };
    if (!("before" in at)) position += 1;
  }
  const next = [...edited.rows.slice(0, position), ...added, ...edited.rows.slice(position)].filter(
    (row) => !removed.has(row.id),
  );
  return {
    status: "applied",
    rows: next,
    transaction: {
      ...edited.transaction,
      ...(addedIds.size === 0 ? {} : { insertedRows: rowPlacements(next, addedIds) }),
      ...(removed.size === 0 ? {} : { deletedRows: rowPlacements(rows, removed) }),
    },
  };
}
