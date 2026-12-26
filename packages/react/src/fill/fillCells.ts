import { fillSourceCell, type BatchCellEdit, type RangeBounds } from "@niano/gridly-core";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import { defaultLabels, type GridLabels } from "../labels.js";
import type { SourceRow, WriteEdits } from "../data/writeCells.js";

export interface FillResult {
  ok: boolean;
  error?: string;
}

/**
 * Repeats the source values over the target range (#57). Values are copied as
 * they are, without text conversion. Same rules as paste: read-only cells are
 * skipped, and invalid values are kept (the form reports them as errors).
 */
export function fillCells<TData>(deps: {
  source: RangeBounds;
  target: RangeBounds;
  columnIds: string[];
  columns: readonly GridColumnMeta[];
  displayedRows: readonly SourceRow<TData>[];
  write: WriteEdits;
  labels?: GridLabels;
}): FillResult {
  const { source, target, columnIds, columns, displayedRows, write, labels = defaultLabels } = deps;
  const visibleColumns = columnIds.map((id) => columns.find((column) => column.id === id));
  const valueAt = (rowIndex: number, columnIndex: number): unknown => {
    const column = visibleColumns[columnIndex];
    const row = displayedRows[rowIndex]?.original as Record<string, unknown> | undefined;
    return column === undefined ? undefined : row?.[column.accessorKey ?? column.id];
  };

  const edits: BatchCellEdit[] = [];
  for (let rowIndex = target.minRowIndex; rowIndex <= target.maxRowIndex; rowIndex += 1) {
    const row = displayedRows[rowIndex];
    if (row === undefined) continue;
    for (
      let columnIndex = target.minColumnIndex;
      columnIndex <= target.maxColumnIndex;
      columnIndex += 1
    ) {
      const column = visibleColumns[columnIndex];
      if (column === undefined || !isCellEditable(column, row.original)) continue;
      const from = fillSourceCell(source, { rowIndex, columnIndex });
      const value = valueAt(from.rowIndex, from.columnIndex);
      edits.push({ rowId: row.id, columnId: column.id, value });
    }
  }
  if (edits.length === 0) {
    return { ok: false, error: labels.grid.fillReadOnly };
  }
  return write(edits) ? { ok: true } : { ok: false, error: labels.grid.fillConflict };
}
