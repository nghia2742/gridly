import type { CellAddress, RowId } from "../types/identity.js";
import { isValidRowId } from "../types/identity.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { updateCells } from "./update.js";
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
 * A row a transaction inserts or deletes, with its data and its place in the
 * version of the rows that has it.
 *
 * The neighbours say where the row goes when the rows around it moved or left
 * since; `index` is only the last resort.
 */
export interface RowPlacement {
  rowId: RowId;
  data: unknown;
  index: number;
  /** Row just before it, or null for the first row. It can belong to the same transaction. */
  previousId: RowId | null;
  /** Nearest row after it that is not part of the same insertion or deletion, or null. */
  nextId: RowId | null;
}

/**
 * A history unit: one logical operation, possibly touching many cells and rows.
 *
 * A multi-cell paste is one transaction so a single undo reverses the entire
 * paste. Changes are collapsed per cell address: duplicates in the source
 * batch collapse to the first previous and final next value.
 *
 * Rows are deleted first, then cells change, then rows are inserted. `changes`
 * therefore only names rows that exist before and after; an inserted row
 * carries its final data itself.
 */
export interface Transaction {
  /** Optional stable identifier supplied by the caller (for example a history id). */
  id?: string;
  changes: CellChange[];
  /** Rows added, in row order. */
  insertedRows?: RowPlacement[];
  /** Rows removed, in row order. */
  deletedRows?: RowPlacement[];
}

/** Swaps previous and next, and inserted and deleted rows, producing the reverse transaction. */
export function invertTransaction(transaction: Transaction): Transaction {
  const { id, changes, insertedRows, deletedRows } = transaction;
  return {
    ...(id === undefined ? {} : { id }),
    changes: changes.map((change) => ({
      address: change.address,
      previous: change.next,
      next: change.previous,
    })),
    ...(deletedRows === undefined ? {} : { insertedRows: deletedRows }),
    ...(insertedRows === undefined ? {} : { deletedRows: insertedRows }),
  };
}

/**
 * Applies a transaction forward, immutably: deletes rows, changes cells, then
 * inserts rows.
 *
 * Changes apply in array order; any invalid part rejects the whole
 * application without writing: a deleted row or changed cell that does not
 * exist, or an inserted row whose ID is taken. Used both for replaying a
 * recorded operation and for undo via `invertTransaction`.
 */
export function applyTransaction<TData>(
  rows: GridRow<TData>[],
  transaction: Transaction,
  columns: GridColumn[],
): UpdateResult<TData> {
  const { changes, insertedRows = [], deletedRows = [] } = transaction;
  let kept = rows;
  if (deletedRows.length > 0) {
    const deleted = new Set(deletedRows.map((row) => row.rowId));
    kept = rows.filter((row) => !deleted.has(row.id));
    if (kept.length !== rows.length - deletedRows.length) {
      return { status: "rejected", reason: "unknown-row" };
    }
  }
  const result = updateCells(
    kept,
    changes.map((change) => ({ address: change.address, value: change.next })),
    columns,
  );
  if (result.status !== "updated") return { status: "rejected", reason: result.reason };
  if (insertedRows.length === 0) return { status: "updated", rows: result.rows };
  const taken = new Set(kept.map((row) => row.id));
  for (const { rowId } of insertedRows) {
    if (!isValidRowId(rowId)) return { status: "rejected", reason: "invalid-address" };
    if (taken.has(rowId)) return { status: "rejected", reason: "duplicate-row" };
    taken.add(rowId);
  }
  const placed = placeInto(result.rows, (index) => result.rows[index]!.id, insertedRows);
  return {
    status: "updated",
    rows: placed.items.map((item, index) =>
      // A placed row is its data alone until here.
      placed.from[index] !== -1
        ? (item as GridRow<TData>)
        : { id: placed.ids[index]!, data: item as TData },
    ),
  };
}

/**
 * Puts rows back next to the neighbours they had: after the previous one, or
 * else before the next one, or else at the old index. Grows with rows +
 * placements, so restoring thousands of rows stays quick.
 *
 * `items` are the rows that are there, with their IDs by `idAt`; a placed row is its data.
 * `from` is the index in `items` of each result, or -1 for a placed one.
 */
export function placeInto(
  items: readonly unknown[],
  idAt: (index: number) => RowId,
  placements: RowPlacement[],
): { items: unknown[]; ids: RowId[]; from: number[] } {
  const wanted = new Set<RowId | null>();
  for (const { previousId, nextId } of placements) wanted.add(previousId).add(nextId);
  const indexById = new Map<RowId, number>();
  for (let index = 0; index < items.length; index += 1) {
    const id = idAt(index);
    if (wanted.has(id) && !indexById.has(id)) indexById.set(id, index);
  }
  // New rows by the gap they go into: gap `i` is before row `i`, the last one after all rows.
  const gaps = new Map<number, RowPlacement[]>();
  const gapOf = new Map<RowId, number>();
  const ordered = [...placements].sort((a, b) => a.index - b.index);
  ordered.forEach((placement, position) => {
    const { rowId, index, previousId, nextId } = placement;
    const inserted = previousId === null ? undefined : gapOf.get(previousId);
    const previous = previousId === null ? undefined : indexById.get(previousId);
    const next = nextId === null ? undefined : indexById.get(nextId);
    let gap: number;
    if (inserted !== undefined) gap = inserted;
    else if (previous !== undefined) gap = previous + 1;
    else if (next !== undefined) gap = next;
    // `position` rows of this insertion stand before it already.
    else gap = Math.max(0, Math.min(index - position, items.length));
    const group = gaps.get(gap) ?? [];
    const last = group.at(-1);
    if (inserted !== undefined && last?.rowId !== previousId) {
      group.splice(group.findIndex((entry) => entry.rowId === previousId) + 1, 0, placement);
    } else {
      group.push(placement);
    }
    gaps.set(gap, group);
    gapOf.set(rowId, gap);
  });
  const placed: unknown[] = [];
  const ids: RowId[] = [];
  const from: number[] = [];
  for (let gap = 0; gap <= items.length; gap += 1) {
    const group = gaps.get(gap);
    if (group !== undefined) {
      for (const { rowId, data } of group) {
        placed.push(data);
        ids.push(rowId);
        from.push(-1);
      }
    }
    if (gap < items.length) {
      placed.push(items[gap]);
      ids.push(idAt(gap));
      from.push(gap);
    }
  }
  return { items: placed, ids, from };
}

/**
 * Describes where `rowIds` stand in `rows`, for `insertedRows` (with the rows
 * after the edit) or `deletedRows` (with the rows before it).
 */
export function rowPlacements<TData>(
  rows: readonly GridRow<TData>[],
  rowIds: ReadonlySet<RowId>,
): RowPlacement[] {
  const placements: RowPlacement[] = [];
  let nextId: RowId | null = null;
  for (let index = rows.length - 1; index >= 0; index -= 1) {
    const row = rows[index]!;
    if (!rowIds.has(row.id)) {
      nextId = row.id;
      continue;
    }
    const previousId = rows[index - 1]?.id ?? null;
    placements.push({ rowId: row.id, data: row.data, index, previousId, nextId });
  }
  return placements.reverse();
}
