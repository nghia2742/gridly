import { fillSourceCell, type BatchCellEdit, type RangeBounds } from "@niano/gridly-core";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import { defaultLabels, type GridLabels } from "../labels.js";
import type { WriteEdits } from "../data/writeCells.js";
import type { RowView } from "../rowModel/view.js";
import { choiceKind } from "../cellTypes/choiceKind.js";
import { cellTypeOf } from "../cellTypes/index.js";
import type { EditPolicy } from "../editing/cellValue.js";
import { detectSeries, type Series } from "./series.js";

export interface FillResult {
  ok: boolean;
  error?: string;
}

/** These hold one of a few values, so counting on from them makes no sense. */
const holdsChoice = (column: GridColumnMeta | undefined) =>
  choiceKind(column) === "one" || column?.editor === "checkbox" || column?.editor === "rating";

/**
 * Fills the target range from the source (#57). Each column of a vertical fill,
 * and each row of a horizontal one, continues the series in its source values
 * when there are at least two; anything else repeats. `switched` (Ctrl/Cmd on
 * release) turns that around: two or more values repeat, a single one counts on.
 *
 * Copied values stay as they are, except text from another column, which is read
 * as a paste is: "1 Feb 2026" becomes a date in a date column. Same rules as paste:
 * read-only cells are skipped, and invalid values are kept (the form reports
 * them as errors).
 */
export function fillCells<TData>(deps: {
  source: RangeBounds;
  target: RangeBounds;
  columnIds: string[];
  columns: readonly GridColumnMeta[];
  /** The rows shown, which the bounds count in. */
  rows: Pick<RowView<TData>, "idAt" | "rowAt"> & Partial<Pick<RowView, "note">>;
  write: WriteEdits;
  policy?: EditPolicy;
  switched?: boolean;
  labels?: GridLabels;
}): FillResult {
  const { source, target, columnIds, columns, rows, write, policy, labels = defaultLabels } = deps;
  const visibleColumns = columnIds.map((id) => columns.find((column) => column.id === id));
  const valueAt = (rowIndex: number, columnIndex: number): unknown => {
    const column = visibleColumns[columnIndex];
    const row = rows.rowAt(rowIndex) as Record<string, unknown> | undefined;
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

  /** Text filled into another column, read as that column's type; the text itself if it is not one. */
  const readFor = (column: GridColumnMeta, rowId: string, current: unknown, text: string) => {
    const kindValue = policy === undefined ? current : policy.kindValue(rowId, column.id, current);
    const parsed = cellTypeOf(column, kindValue).parse?.(text, column, "paste", labels.cells);
    return parsed?.ok === true ? parsed.value : text;
  };

  const edits: BatchCellEdit[] = [];
  for (let rowIndex = target.minRowIndex; rowIndex <= target.maxRowIndex; rowIndex += 1) {
    const original = rows.rowAt(rowIndex);
    const rowId = rows.idAt(rowIndex);
    if (original === undefined || rowId === undefined) continue;
    // Writing to the row finds it by its ID.
    rows.note?.(rowIndex);
    for (
      let columnIndex = target.minColumnIndex;
      columnIndex <= target.maxColumnIndex;
      columnIndex += 1
    ) {
      const column = visibleColumns[columnIndex];
      if (column === undefined || !isCellEditable(column, original)) continue;
      const from = fillSourceCell(source, { rowIndex, columnIndex });
      const series =
        useSeries && !holdsChoice(column)
          ? seriesOf(vertical ? from.columnIndex : from.rowIndex)
          : null;
      const index = vertical ? rowIndex - source.minRowIndex : columnIndex - source.minColumnIndex;
      const value = series?.(index) ?? valueAt(from.rowIndex, from.columnIndex);
      const isForeign = visibleColumns[from.columnIndex] !== column;
      edits.push({
        rowId,
        columnId: column.id,
        value:
          isForeign && typeof value === "string"
            ? readFor(column, rowId, valueAt(rowIndex, columnIndex), value)
            : value,
      });
    }
  }
  if (edits.length === 0) {
    return { ok: false, error: labels.grid.fillReadOnly };
  }
  return write(edits) ? { ok: true } : { ok: false, error: labels.grid.fillConflict };
}
