import { fillSourceCell, type BatchCellEdit, type RangeBounds } from "@niano/gridly-core";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import { defaultLabels, type GridLabels } from "../labels.js";
import type { SourceRow, WriteEdits } from "../data/writeCells.js";
import { detectSeries, type Series } from "./series.js";

export interface FillResult {
  ok: boolean;
  error?: string;
}

/** These hold one of a few values, so counting on from them makes no sense. */
const holdsChoice = (column: GridColumnMeta | undefined) =>
  column?.editor === "select" || column?.editor === "checkbox";

/**
 * Fills the target range from the source (#57). Each column of a vertical fill,
 * and each row of a horizontal one, continues the series in its source values
 * when there are at least two; anything else repeats. `switched` (Ctrl/Cmd on
 * release) turns that around: two or more values repeat, a single one counts on.
 *
 * Copied values stay as they are, without text conversion. Same rules as paste:
 * read-only cells are skipped, and invalid values are kept (the form reports
 * them as errors).
 */
export function fillCells<TData>(deps: {
  source: RangeBounds;
  target: RangeBounds;
  columnIds: string[];
  columns: readonly GridColumnMeta[];
  displayedRows: readonly SourceRow<TData>[];
  write: WriteEdits;
  switched?: boolean;
  labels?: GridLabels;
}): FillResult {
  const { source, target, columnIds, columns, displayedRows, write, labels = defaultLabels } = deps;
  const visibleColumns = columnIds.map((id) => columns.find((column) => column.id === id));
  const valueAt = (rowIndex: number, columnIndex: number): unknown => {
    const column = visibleColumns[columnIndex];
    const row = displayedRows[rowIndex]?.original as Record<string, unknown> | undefined;
    return column === undefined ? undefined : row?.[column.accessorKey ?? column.id];
  };

  const vertical =
    target.minColumnIndex === source.minColumnIndex &&
    target.maxColumnIndex === source.maxColumnIndex;
  const length = vertical
    ? source.maxRowIndex - source.minRowIndex + 1
    : source.maxColumnIndex - source.minColumnIndex + 1;
  const useSeries = length > 1 !== (deps.switched === true);
  const found = new Map<number, Series | null>();
  /** The series of one source column (vertical) or source row. */
  const seriesOf = (line: number): Series | null => {
    const known = found.get(line);
    if (known !== undefined) return known;
    const values = Array.from({ length }, (_, index) =>
      vertical
        ? valueAt(source.minRowIndex + index, line)
        : valueAt(line, source.minColumnIndex + index),
    );
    const choices = vertical
      ? holdsChoice(visibleColumns[line])
      : visibleColumns
          .slice(source.minColumnIndex, source.maxColumnIndex + 1)
          .some((column) => holdsChoice(column));
    const series = choices ? null : detectSeries(values);
    found.set(line, series);
    return series;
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
      const series =
        useSeries && !holdsChoice(column)
          ? seriesOf(vertical ? from.columnIndex : from.rowIndex)
          : null;
      const index = vertical ? rowIndex - source.minRowIndex : columnIndex - source.minColumnIndex;
      const value = series?.(index) ?? valueAt(from.rowIndex, from.columnIndex);
      edits.push({ rowId: row.id, columnId: column.id, value });
    }
  }
  if (edits.length === 0) {
    return { ok: false, error: labels.grid.fillReadOnly };
  }
  return write(edits) ? { ok: true } : { ok: false, error: labels.grid.fillConflict };
}
