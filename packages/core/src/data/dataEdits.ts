import type { ColumnId, RowId } from "../types/identity.js";
import { isValidColumnId, isValidRowId } from "../types/identity.js";
import type { GridColumn } from "../types/column.js";
import type { BatchCellEdit } from "./batch.js";
import type { EditsRejectReason, GridEdits } from "./rowEdits.js";
import { placeInto, type CellChange, type RowPlacement, type Transaction } from "./transaction.js";

/**
 * Plain rows with their IDs looked up by position. The functions here work on it without
 * making an object, a map or a set entry per row.
 */
export interface RowLookup<TData> {
  readonly data: readonly TData[];
  idAt(index: number): RowId;
  /** -1 when no row has the ID. `hint` is where the row may be. */
  indexOf(id: RowId, hint?: number): number;
}

export type DataResult<TData> =
  | {
      status: "applied";
      data: TData[];
      transaction: Transaction;
      /** Positions of the edited rows, in order; null when rows were added or deleted. */
      touched: number[] | null;
      /** The IDs of `data`, when rows were added or deleted; otherwise they are as before. */
      ids: RowId[] | null;
    }
  | { status: "rejected"; reason: EditsRejectReason };

interface Written<TData> {
  data: TData[];
  touched: number[];
  changes: CellChange[];
}

/** Checks every edit, then writes them into one copy of the rows. */
function writeData<TData>(
  rows: RowLookup<TData>,
  edits: BatchCellEdit[],
  columns: GridColumn[],
  removed?: ReadonlySet<RowId>,
): Written<TData> | EditsRejectReason {
  const fields = new Map<ColumnId, string>(
    columns.map((column) => [column.id, column.accessorKey ?? column.id]),
  );
  if (removed !== undefined && edits.some((edit) => removed.has(edit.rowId))) return "unknown-row";
  const places = new Array<number>(edits.length);
  for (let at = 0; at < edits.length; at += 1) {
    const { rowId, columnId } = edits[at]!;
    if (!isValidRowId(rowId) || !isValidColumnId(columnId)) return "invalid-address";
    const index = rows.indexOf(rowId);
    if (index === -1) return "unknown-row";
    if (!fields.has(columnId)) return "unknown-column";
    places[at] = index;
  }
  const data = rows.data.slice();
  /** The copy of each edited row, with its changes so far. */
  const copies = new Map<number, { copy: Record<string, unknown>; own: CellChange[] }>();
  const changes: CellChange[] = [];
  for (let at = 0; at < edits.length; at += 1) {
    const { rowId, columnId, value } = edits[at]!;
    const index = places[at]!;
    let row = copies.get(index);
    if (row === undefined) {
      row = { copy: { ...(data[index] as object) }, own: [] };
      copies.set(index, row);
      data[index] = row.copy as TData;
    }
    const field = fields.get(columnId)!;
    // Looked up among the row's own: a key per cell is slow for a large paste.
    const existing = row.own.find((change) => change.address.columnId === columnId);
    if (existing === undefined) {
      const change = { address: { rowId, columnId }, previous: row.copy[field], next: value };
      row.own.push(change);
      changes.push(change);
    } else existing.next = value;
    row.copy[field] = value;
  }
  const touched = [...copies.keys()].sort((a, b) => a - b);
  return { data, touched, changes };
}

/** Where the rows at `places` (in order) stand, as `rowPlacements` describes it. */
function placementsAt<TData>(
  data: readonly TData[],
  idAt: (index: number) => RowId,
  places: readonly number[],
): RowPlacement[] {
  const placements = new Array<RowPlacement>(places.length);
  let after = -1;
  for (let at = places.length - 1; at >= 0; at -= 1) {
    const index = places[at]!;
    if (places[at + 1] !== index + 1) after = index + 1;
    placements[at] = {
      rowId: idAt(index),
      data: data[index],
      index,
      previousId: index > 0 ? idAt(index - 1) : null,
      nextId: after < data.length ? idAt(after) : null,
    };
  }
  return placements;
}

/**
 * `applyEdits` for plain rows: cell edits, new rows and deleted rows as one operation, all or
 * nothing. Cell edits cost one copy of the array and the edited rows; adding or deleting rows
 * passes over all rows once.
 */
export function applyDataEdits<TData>(
  rows: RowLookup<TData>,
  { cells = [], insert, remove = [] }: GridEdits<TData>,
  columns: GridColumn[],
): DataResult<TData> {
  const rejected = (reason: EditsRejectReason) => ({ status: "rejected" as const, reason });
  const removed = new Set(remove);
  const gone: number[] = [];
  for (const id of removed) {
    const index = rows.indexOf(id);
    if (index === -1) return rejected("unknown-row");
    gone.push(index);
  }
  const written = writeData(rows, cells, columns, removed);
  if (typeof written === "string") return rejected(written);
  const added = insert?.rows ?? [];
  const { changes } = written;
  if (added.length === 0 && removed.size === 0) {
    const { data, touched } = written;
    return { status: "applied", data, transaction: { changes }, touched, ids: null };
  }

  const addedIds = new Set<RowId>();
  for (const { id } of added) {
    if (!isValidRowId(id)) return rejected("invalid-address");
    if (addedIds.has(id)) return rejected("duplicate-row");
    addedIds.add(id);
  }
  const count = rows.data.length;
  let position = count;
  if (insert?.at !== undefined) {
    const at = insert.at;
    position = rows.indexOf("before" in at ? at.before : at.after);
    if (position === -1) {
      // A taken ID is reported before a missing place, as `applyEdits` does.
      for (let index = 0; index < count; index += 1) {
        if (addedIds.has(rows.idAt(index))) return rejected("duplicate-row");
      }
      return rejected("unknown-row");
    }
    if (!("before" in at)) position += 1;
  }
  gone.sort((a, b) => a - b);

  const data = new Array<TData>(count + added.length - gone.length);
  const ids = new Array<RowId>(data.length);
  let length = 0;
  let next = 0;
  let firstAdded = 0;
  // One new ID is compared: asking a set hashes every ID it is asked about.
  const only = added.length === 1 ? added[0]!.id : undefined;
  for (let index = 0; index <= count; index += 1) {
    if (index === position) {
      firstAdded = length;
      for (const row of added) {
        data[length] = row.data;
        ids[length++] = row.id;
      }
    }
    if (index === count) break;
    const id = rows.idAt(index);
    if (only === undefined ? added.length > 0 && addedIds.has(id) : id === only) {
      return rejected("duplicate-row");
    }
    if (gone[next] === index) {
      next += 1;
      continue;
    }
    data[length] = written.data[index]!;
    ids[length++] = id;
  }
  return {
    status: "applied",
    data,
    ids,
    touched: null,
    transaction: {
      changes,
      ...(added.length === 0
        ? {}
        : {
            insertedRows: placementsAt(
              data,
              (index) => ids[index]!,
              added.map((_, index) => firstAdded + index),
            ),
          }),
      ...(removed.size === 0
        ? {}
        : { deletedRows: placementsAt(rows.data, (index) => rows.idAt(index), gone) }),
    },
  };
}

/** `applyTransaction` for plain rows. The transaction of the result is the one given. */
export function applyDataTransaction<TData>(
  rows: RowLookup<TData>,
  transaction: Transaction,
  columns: GridColumn[],
): DataResult<TData> {
  const rejected = (reason: EditsRejectReason) => ({ status: "rejected" as const, reason });
  const { changes, insertedRows = [], deletedRows = [] } = transaction;
  const deleted = new Set<RowId>();
  const gone: number[] = [];
  for (const { rowId, index } of deletedRows) {
    const at = rows.indexOf(rowId, index);
    if (at === -1 || deleted.has(rowId)) return rejected("unknown-row");
    deleted.add(rowId);
    gone.push(at);
  }
  const written = writeData(
    rows,
    changes.map(({ address, next }) => ({ ...address, value: next })),
    columns,
    deleted,
  );
  if (typeof written === "string") return rejected(written);
  if (insertedRows.length === 0 && deletedRows.length === 0) {
    const { data, touched } = written;
    return { status: "applied", data, transaction, touched, ids: null };
  }

  gone.sort((a, b) => a - b);
  const kept = new Array<TData>(rows.data.length - gone.length);
  const keptIds = new Array<RowId>(kept.length);
  let length = 0;
  for (let index = 0, next = 0; index < rows.data.length; index += 1) {
    if (gone[next] === index) {
      next += 1;
      continue;
    }
    kept[length] = written.data[index]!;
    keptIds[length++] = rows.idAt(index);
  }
  const taken = new Set<RowId>();
  for (const { rowId } of insertedRows) {
    if (!isValidRowId(rowId)) return rejected("invalid-address");
    if (taken.has(rowId)) return rejected("duplicate-row");
    taken.add(rowId);
  }
  for (const id of keptIds) if (taken.has(id)) return rejected("duplicate-row");
  if (insertedRows.length === 0) {
    return { status: "applied", data: kept, transaction, touched: null, ids: keptIds };
  }
  const { items, ids } = placeInto(kept, (index) => keptIds[index]!, insertedRows);
  return { status: "applied", data: items as TData[], transaction, touched: null, ids };
}
