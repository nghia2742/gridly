import {
  applyEdits,
  type BatchCellEdit,
  type GridColumn,
  type GridRow,
  type RowInsertion,
  type Transaction,
} from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import type { GridColumnMeta } from "../components/types.js";

/** One source row with its stable ID, in the order of the consumer's `data`. */
export interface SourceRow<TData> {
  id: string;
  original: TData;
}

export interface WriteResult<TData> {
  nextData: TData[];
  /** Its `changes` hold only cells whose value really changed. */
  transaction: Transaction;
}

/** A row to add, with the ID it resolved to. */
export interface NewRow<TData> extends SourceRow<TData> {
  /** The row as it was created, before anything was filled in; its values say what kind each cell is. */
  created: TData;
}

/** Rows that are added or deleted together with an edit. */
export interface RowEdits<TData> {
  insert?: { rows: readonly SourceRow<TData>[]; at?: RowInsertion<TData>["at"] } | undefined;
  remove?: readonly string[] | undefined;
}

/** Applies cell edits to the grid's data; false when a target no longer exists. */
export type WriteEdits = (edits: BatchCellEdit[]) => boolean;

/** Applies cell edits and adds `newRows` at the end, as one edit. */
export type WriteCellsAndRows<TData> = (
  edits: BatchCellEdit[],
  newRows?: NewRow<TData>[],
) => boolean;

/** Core's view of the columns: identity, data field and when two values are equal. */
export function toCoreColumns(columns: readonly GridColumnMeta[]): GridColumn[] {
  return columns.map((column) => {
    const { equals } = cellTypeOf(column);
    return {
      id: column.id,
      accessorKey: column.accessorKey ?? column.id,
      ...(equals === undefined ? {} : { equals }),
    };
  });
}

/** Core's view of the rows. */
export function toCoreRows<TData>(rows: readonly SourceRow<TData>[]): GridRow<TData>[] {
  return rows.map((row) => ({ id: row.id, data: row.original }));
}

/**
 * The one way Gridly turns edits of cells and rows into next data. `rows` is every source
 * row, including filtered-out ones. All edits are applied or none (null).
 * Callers validate the values first.
 */
export function writeCells<TData>(
  rows: readonly SourceRow<TData>[],
  columns: readonly GridColumnMeta[],
  edits: BatchCellEdit[],
  { insert, remove }: RowEdits<TData> = {},
): WriteResult<TData> | null {
  const coreColumns = toCoreColumns(columns);
  const result = applyEdits(
    toCoreRows(rows),
    {
      cells: edits,
      insert: insert && { rows: toCoreRows(insert.rows), at: insert.at },
      remove,
    },
    coreColumns,
  );
  if (result.status !== "applied") return null;
  const equality = new Map(coreColumns.map((column) => [column.id, column.equals ?? Object.is]));
  return {
    nextData: result.rows.map((row) => row.data),
    transaction: {
      ...result.transaction,
      changes: result.transaction.changes.filter(
        ({ address, previous, next }) => !equality.get(address.columnId)?.(previous, next),
      ),
    },
  };
}

/** Whether an edit did anything, and so is worth an undo step. */
export function hasEffect({ changes, insertedRows, deletedRows }: Transaction): boolean {
  return changes.length > 0 || insertedRows !== undefined || deletedRows !== undefined;
}
