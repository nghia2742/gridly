import { fillSourceCell, type BatchCellEdit, type RangeBounds } from "@gridly/core";
import { cellKind } from "../components/columnValidate.js";
import { prepareCellValue, STRICT_POLICY, type EditPolicy } from "../editing/cellValue.js";
import type { GridColumnMeta } from "../components/types.js";
import type { SourceRow, WriteEdits } from "../data/writeCells.js";

export interface FillResult {
  ok: boolean;
  error?: string;
}

/**
 * Repeats the source values over the target range (#57). Values are copied as
 * they are, without text conversion. Same rules as paste: read-only cells are
 * skipped, and one invalid value rejects the whole fill.
 */
export function fillCells<TData>(deps: {
  source: RangeBounds;
  target: RangeBounds;
  columnIds: string[];
  columns: readonly GridColumnMeta[];
  displayedRows: readonly SourceRow<TData>[];
  write: WriteEdits;
  /** Default: reject the whole fill on one invalid value. */
  policy?: EditPolicy;
}): FillResult {
  const { source, target, columnIds, columns, displayedRows, write, policy = STRICT_POLICY } = deps;
  const visibleColumns = columnIds.map((id) => columns.find((column) => column.id === id));
  const valueAt = (rowIndex: number, columnIndex: number): unknown => {
    const column = visibleColumns[columnIndex];
    const row = displayedRows[rowIndex]?.original as Record<string, unknown> | undefined;
    return column === undefined ? undefined : row?.[column.accessorKey ?? column.id];
  };

  const edits: BatchCellEdit[] = [];
  // A long fill repeats a few values, so each one is validated once per column and kind.
  const valid = new Set<string>();
  for (let rowIndex = target.minRowIndex; rowIndex <= target.maxRowIndex; rowIndex += 1) {
    const row = displayedRows[rowIndex];
    if (row === undefined) continue;
    for (
      let columnIndex = target.minColumnIndex;
      columnIndex <= target.maxColumnIndex;
      columnIndex += 1
    ) {
      const column = visibleColumns[columnIndex];
      if (column?.editable !== true) continue;
      const from = fillSourceCell(source, { rowIndex, columnIndex });
      const value = valueAt(from.rowIndex, from.columnIndex);
      // An empty target says nothing about the kind; the value itself does.
      const kindValue =
        policy.kindValue(row.id, column.id, valueAt(rowIndex, columnIndex)) ?? value;
      if (policy.keepInvalid) {
        edits.push({ rowId: row.id, columnId: column.id, value });
        continue;
      }
      const key = `${from.rowIndex}:${from.columnIndex}:${columnIndex}:${cellKind(column, kindValue)}`;
      if (!valid.has(key)) {
        const prepared = prepareCellValue(column, kindValue, value);
        if (!prepared.ok) return { ok: false, error: `Fill rejected: ${prepared.message}` };
        valid.add(key);
      }
      edits.push({ rowId: row.id, columnId: column.id, value });
    }
  }
  if (edits.length === 0) {
    return { ok: false, error: "Fill rejected: the target cells are read-only" };
  }
  return write(edits) ? { ok: true } : { ok: false, error: "Fill rejected: the data has changed" };
}
