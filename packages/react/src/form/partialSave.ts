import { idRows, placeRows, placesOf } from "./placeRows.js";
import type { GridCellError, GridServerError, GridSubmitResult } from "./useGridForm.js";

/** A row `onSubmit` refused as a whole. */
export interface GridRowError {
  rowId: string;
  message: string;
}

/** A row error with the draft row it was given for; undefined for a deleted row. */
export interface StoredRowError extends GridRowError {
  row: unknown;
}

/** What the answer of `onSubmit` means for the rows that were sent. */
export interface SubmitVerdict {
  cellErrors: GridCellError[];
  rowErrors: GridRowError[];
  /** IDs of the changed, added and deleted rows that are saved now. */
  saved: ReadonlySet<string>;
  /** The other rows that were sent. */
  unsaved: ReadonlySet<string>;
}

/**
 * A row is saved whole or not at all, and an error always keeps its row
 * unsaved: a row that were both would leave the user with a rejected value and
 * no way to tell which of its other values the server has.
 */
export function readVerdict(
  { errors = [], saved: savedRows }: GridSubmitResult,
  sent: readonly string[],
): SubmitVerdict {
  const refused = new Set(errors.map((error) => error.rowId));
  const listed = Array.isArray(savedRows) ? new Set<string>(savedRows) : undefined;
  // An error for a row nobody sent belongs to one that was, under another ID. "The others" would
  // count that row as saved, so then none is.
  const sentIds = new Set(sent);
  const unknown = errors.find((error) => !sentIds.has(error.rowId))?.rowId;
  const others = savedRows === "others" && unknown === undefined;
  if (savedRows === "others" && !others) {
    console.error(
      `Gridly: onSubmit returned saved: "others" with an error for the row ${JSON.stringify(unknown)}, ` +
        "which was not submitted. No row counts as saved. Return errors with the submitted row IDs.",
    );
  }
  const isSaved = (id: string) => {
    if (refused.has(id)) return false;
    if (listed !== undefined) return listed.has(id);
    return others || errors.length === 0;
  };
  return {
    cellErrors: errors.filter(isCellError).map(({ rowId, columnId, message }) => ({
      rowId,
      columnId,
      message,
      source: "server" as const,
    })),
    rowErrors: errors
      .filter((error) => !isCellError(error))
      .map(({ rowId, message }) => ({ rowId, message })),
    saved: new Set(sent.filter(isSaved)),
    unsaved: new Set(sent.filter((id) => !isSaved(id))),
  };
}

function isCellError(error: GridServerError): error is GridServerError & { columnId: string } {
  return error.columnId !== undefined;
}

/**
 * The original rows after only some of the submitted rows were saved: saved
 * rows as they were sent, without the deleted ones, with the added ones in
 * their places. Every other row stays as it was, so it still counts as changed.
 */
export function partlySavedRows<TData>(
  base: readonly TData[],
  submitted: readonly TData[],
  saved: ReadonlySet<string>,
  getRowId: (row: TData, index: number) => string,
): TData[] {
  const before = idRows(base, getRowId);
  const sent = idRows(submitted, getRowId);
  const beforeIds = new Set(before.map((row) => row.id));
  const sentById = new Map(sent.map((row) => [row.id, row]));
  const kept = before.flatMap((row) => {
    if (!saved.has(row.id)) return [row];
    const now = sentById.get(row.id);
    return now === undefined ? [] : [now];
  });
  const added = placesOf(sent, (id) => beforeIds.has(id)).filter((row) => saved.has(row.id));
  return placeRows(kept, added).map((row) => row.row);
}
