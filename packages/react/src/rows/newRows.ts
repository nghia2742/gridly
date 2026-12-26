import { isValidRowId } from "@niano/gridly-core";
import type { NewRow } from "../data/writeCells.js";

/** Reads the ID of a row, as `getRowId` of the grid does. */
export type ReadRowId<TData> = (row: TData, index: number) => string;

/** Returns the row with another ID. */
export type WriteRowId<TData> = (row: TData, rowId: string) => TData;

/** Why `addRows`, `insertRow`, `duplicateRow` or `deleteRows` did nothing. */
export type GridRowsRejectReason =
  /** The form has no `createRow`. */
  | "no-create-row"
  /** `createRow` returned a row whose ID is already used, or the same ID twice. */
  | "duplicate-id"
  /** `createRow` returned a row whose ID is empty or has spaces around it. */
  | "invalid-id"
  /** The row to insert next to, duplicate or delete is not in the data. */
  | "unknown-row"
  /** `getRowId` depends on the position of a row, or the ID of a copy cannot be written. */
  | "unstable-id";

/** How a call that adds or deletes rows ended. */
export type GridRowsOutcome =
  /** Done, as one undo step. The IDs of the added or deleted rows, in order. */
  | { status: "applied"; rowIds: string[] }
  /** Nothing was changed. */
  | { status: "rejected"; reason: GridRowsRejectReason };

export type IdentifiedRows<TData> =
  { ok: true; rows: NewRow<TData>[] } | { ok: false; reason: "duplicate-id" | "invalid-id" };

/**
 * Reads the IDs of rows that are about to be added. One unusable ID refuses
 * them all: two rows with the same ID would share their edits, errors and undo.
 */
export function identifyRows<TData>(
  rows: readonly { row: TData; created: TData }[],
  getRowId: ReadRowId<TData>,
  used: ReadonlySet<string>,
  firstIndex: number,
): IdentifiedRows<TData> {
  const seen = new Set<string>();
  const identified: NewRow<TData>[] = [];
  for (const { row, created } of rows) {
    const id = getRowId(row, firstIndex + identified.length);
    if (!isValidRowId(id)) return { ok: false, reason: "invalid-id" };
    if (used.has(id) || seen.has(id)) return { ok: false, reason: "duplicate-id" };
    seen.add(id);
    identified.push({ id, original: row, created });
  }
  return { ok: true, rows: identified };
}

/**
 * The row with `rowId` as its ID, or null when there is no way to write it.
 *
 * `getRowId` only reads, so without a `setRowId` the field that holds the ID
 * is found by trying: the one field that, once written, makes `getRowId`
 * return the new ID. `from` is a row that has the ID already; its value is
 * copied as it is, so a number stays a number.
 */
export function withRowId<TData>(
  row: TData,
  rowId: string,
  getRowId: ReadRowId<TData>,
  setRowId: WriteRowId<TData> | undefined,
  from?: TData,
): TData | null {
  const reads = (candidate: TData) => getRowId(candidate, -1) === rowId;
  if (setRowId !== undefined) {
    const written = setRowId(row, rowId);
    return reads(written) ? written : null;
  }
  const record = row as Record<string, unknown>;
  const source = from as Record<string, unknown> | undefined;
  for (const key of new Set(["id", ...Object.keys(source ?? record)])) {
    const asNumber = typeof record[key] === "number" && String(Number(rowId)) === rowId;
    const value = source === undefined ? (asNumber ? Number(rowId) : rowId) : source[key];
    const candidate = { ...record, [key]: value } as TData;
    if (reads(candidate)) return candidate;
  }
  return null;
}
