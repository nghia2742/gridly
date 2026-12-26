import {
  applyBatch,
  type BatchCellEdit,
  type GridColumn,
  type GridRow,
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
  /** Only cells whose value really changed; empty when the edit changed nothing. */
  transaction: Transaction;
}

/** Applies cell edits to the grid's data; false when a target no longer exists. */
export type WriteEdits = (edits: BatchCellEdit[]) => boolean;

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
 * The one way Gridly turns cell edits into next data. `rows` is every source
 * row, including filtered-out ones. All edits are applied or none (null).
 * Callers validate the values first.
 */
export function writeCells<TData>(
  rows: readonly SourceRow<TData>[],
  columns: readonly GridColumnMeta[],
  edits: BatchCellEdit[],
): WriteResult<TData> | null {
  const coreColumns = toCoreColumns(columns);
  const result = applyBatch(toCoreRows(rows), edits, coreColumns);
  if (result.status !== "applied") return null;
  const equality = new Map(coreColumns.map((column) => [column.id, column.equals ?? Object.is]));
  return {
    nextData: result.rows.map((row) => row.data),
    transaction: {
      changes: result.transaction.changes.filter(
        ({ address, previous, next }) => !equality.get(address.columnId)?.(previous, next),
      ),
    },
  };
}
