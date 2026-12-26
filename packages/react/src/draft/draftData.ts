import type { GridColumnDef } from "../components/types.js";
import { toCoreColumns } from "../data/writeCells.js";
import { idRows, placeRows, placesOf, type PlacedRow } from "../form/placeRows.js";
import type { GridCellChange } from "../form/useGridForm.js";
import { sameValue } from "../rows/heldRows.js";
import { decodeValue, encodeValue } from "./encodeValue.js";

/** One change of a stored draft that did not go back into the form. */
export interface GridDroppedDraftChange {
  kind: "cell" | "added-row" | "deleted-row";
  rowId: string;
  /** Only for a cell. */
  columnId?: string;
  /** What the draft held: the value of a cell, or the added row. Absent for `not-stored`. */
  value?: unknown;
  /**
   * `conflict`: the original data changed after the draft was made, or an
   * added row's ID is in use; `missing`: the row or column is not there any more;
   * `not-stored`: the value could not be written as JSON, for example a class instance.
   */
  reason: "conflict" | "missing" | "not-stored";
}

/** What came back from a stored draft. Changes the original data already has are not counted. */
export interface GridRestoredDraft {
  savedAt: Date;
  /** Changed cells that were restored. */
  cells: number;
  addedRows: number;
  deletedRows: number;
  /** Changes that were not restored; the form shows the original data there. */
  dropped: GridDroppedDraftChange[];
}

/** Format of the stored text; another number is not read. */
const FORMAT = 1;

type Lost = Pick<GridDroppedDraftChange, "kind" | "rowId" | "columnId">;

/** The stored differences. Values are encoded; see `encodeValue`. */
export interface StoredDraft {
  format: typeof FORMAT;
  version: string | number | null;
  savedAt: number;
  /** Row ID, column ID, original value, draft value. */
  cells: [rowId: string, columnId: string, original: unknown, value: unknown][];
  /** `created` is left out when the row is still as it was created. */
  added: { id: string; after: string | null; row: unknown; created?: unknown }[];
  /** The ID of a deleted row, and a print of its original values to see a conflict. */
  deleted: [rowId: string, print: string][];
  /** Changes with a value that cannot be stored. */
  lost: Lost[];
}

export interface DraftSource<TData> {
  base: TData[];
  data: TData[];
  created: ReadonlyMap<string, TData>;
  changes: readonly GridCellChange[];
  deletedRows: readonly TData[];
  deletedIds: readonly string[];
}

type ReadRowId<TData> = (row: TData, index: number) => string;

export function toStoredDraft<TData>(
  { base, data, created, changes, deletedRows, deletedIds }: DraftSource<TData>,
  columns: readonly GridColumnDef<TData>[],
  getRowId: ReadRowId<TData>,
  version: string | number | undefined,
): StoredDraft {
  const draft: StoredDraft = {
    format: FORMAT,
    version: version ?? null,
    savedAt: Date.now(),
    cells: [],
    added: [],
    deleted: deletedRows.map((row, index) => [deletedIds[index]!, printOf(row, columns)]),
    lost: [],
  };
  for (const { rowId, columnId, previous, next } of changes) {
    const original = encodeValue(previous);
    const value = encodeValue(next);
    // Without the original value a conflict could not be seen, so both or nothing.
    if (original === undefined || value === undefined) {
      draft.lost.push({ kind: "cell", rowId, columnId });
    } else draft.cells.push([rowId, columnId, original, value]);
  }
  const baseIds = new Set(base.map(getRowId));
  for (const { id, row, after } of placesOf(idRows(data, getRowId), (id) => baseIds.has(id))) {
    const start = created.get(id) ?? row;
    const encoded = encodeValue(row);
    const encodedStart = sameValue(start, row) ? encoded : encodeValue(start);
    if (encoded === undefined || encodedStart === undefined) {
      draft.lost.push({ kind: "added-row", rowId: id });
    } else {
      draft.added.push({
        id,
        after,
        row: encoded,
        ...(encodedStart === encoded ? {} : { created: encodedStart }),
      });
    }
  }
  return draft;
}

/** Reads the stored text; null when it is not a draft of this format and version. */
export function parseDraft(text: string, version: string | number | undefined): StoredDraft | null {
  try {
    const draft = JSON.parse(text) as StoredDraft;
    const isText = (value: unknown) => typeof value === "string";
    const valid =
      draft.format === FORMAT &&
      draft.version === (version ?? null) &&
      Number.isFinite(draft.savedAt) &&
      draft.cells.every((cell) => cell.length === 4 && isText(cell[0]) && isText(cell[1])) &&
      draft.added.every(
        ({ id, after, row }) =>
          isText(id) &&
          (after === null || isText(after)) &&
          typeof row === "object" &&
          row !== null,
      ) &&
      draft.deleted.every((row) => isText(row[0]) && isText(row[1])) &&
      draft.lost.every((change) => isText(change.rowId));
    return valid ? draft : null;
  } catch {
    return null;
  }
}

/**
 * Applies a stored draft to the original rows of now. A cell is restored only
 * while its original value is still the one the user saw; otherwise the draft
 * would write over somebody else's change without anyone noticing.
 * Throws when the stored values cannot be read.
 */
export function restoreDraft<TData>(
  draft: StoredDraft,
  base: readonly TData[],
  columns: readonly GridColumnDef<TData>[],
  getRowId: ReadRowId<TData>,
): { data: TData[]; created: Map<string, TData>; report: GridRestoredDraft } {
  const rows = idRows(base, getRowId);
  const byId = new Map(rows.map(({ id, row }) => [id, row]));
  const fields = new Map(toCoreColumns(columns).map((column) => [column.id, column]));
  const report: GridRestoredDraft = {
    savedAt: new Date(draft.savedAt),
    cells: 0,
    addedRows: 0,
    deletedRows: 0,
    dropped: draft.lost.map((change) => ({ ...change, reason: "not-stored" })),
  };

  const patches = new Map<string, Record<string, unknown>>();
  for (const [rowId, columnId, original, stored] of draft.cells) {
    const value = decodeValue(stored);
    const row = byId.get(rowId) as Record<string, unknown> | undefined;
    const column = fields.get(columnId);
    if (row === undefined || column === undefined) {
      report.dropped.push({ kind: "cell", rowId, columnId, value, reason: "missing" });
      continue;
    }
    const field = column.accessorKey ?? column.id;
    const same = (a: unknown, b: unknown) => sameValue(a, b) || column.equals?.(a, b) === true;
    if (same(row[field], value)) continue;
    if (!same(row[field], decodeValue(original))) {
      report.dropped.push({ kind: "cell", rowId, columnId, value, reason: "conflict" });
      continue;
    }
    const patch = patches.get(rowId) ?? {};
    patch[field] = value;
    patches.set(rowId, patch);
    report.cells += 1;
  }

  const deleted = new Set<string>();
  for (const [rowId, print] of draft.deleted) {
    const row = byId.get(rowId);
    if (row === undefined) continue;
    if (printOf(row, columns) !== print) {
      report.dropped.push({ kind: "deleted-row", rowId, reason: "conflict" });
    } else deleted.add(rowId);
  }
  report.deletedRows = deleted.size;

  const created = new Map<string, TData>();
  const added: PlacedRow<TData>[] = [];
  for (const stored of draft.added) {
    const { id, after } = stored;
    const row = decodeValue(stored.row) as TData;
    const existing = byId.get(id);
    if (existing !== undefined && printOf(existing, columns) === printOf(row, columns)) continue;
    if (existing !== undefined || created.has(id) || getRowId(row, -1) !== id) {
      report.dropped.push({ kind: "added-row", rowId: id, value: row, reason: "conflict" });
      continue;
    }
    created.set(id, stored.created === undefined ? row : (decodeValue(stored.created) as TData));
    added.push({ id, row, after });
  }
  report.addedRows = added.length;

  const edited = rows.map(({ id, row }) => {
    const patch = patches.get(id);
    return { id, row: patch === undefined ? row : { ...row, ...patch } };
  });
  const data = placeRows(edited, added)
    .filter(({ id }) => !deleted.has(id))
    .map(({ row }) => row);
  return { data, created, report };
}

/** A short text that differs when a value the grid shows differs. */
function printOf<TData>(row: TData, columns: readonly GridColumnDef<TData>[]): string {
  const values = columns.map((column) => {
    const value = (row as Record<string, unknown>)[column.accessorKey ?? column.id];
    return encodeValue(value) ?? "?";
  });
  const text = JSON.stringify(values);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }
  return `${text.length}.${(hash >>> 0).toString(36)}`;
}
