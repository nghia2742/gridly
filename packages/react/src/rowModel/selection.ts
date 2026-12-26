/**
 * Cell selection as rectangles of row and column positions. Ranges are kept by the IDs of their
 * corners; rows are found by position only when a range is looked at.
 */
import type { CellAddress, RangeBounds } from "@niano/gridly-core";
import type { GridCellSelectionRange, GridCellSelectionState } from "../components/types.js";
import type { RowView } from "./view.js";

/** The rectangle between two corners, or undefined when one of them is not shown. */
export function boundsBetween(
  anchor: CellAddress,
  focus: CellAddress,
  rows: Pick<RowView, "positionOf">,
  columnIds: readonly string[],
): RangeBounds | undefined {
  const anchorRow = rows.positionOf(anchor.rowId);
  const focusRow = rows.positionOf(focus.rowId);
  const anchorColumn = columnIds.indexOf(anchor.columnId);
  const focusColumn = columnIds.indexOf(focus.columnId);
  if (anchorRow < 0 || focusRow < 0 || anchorColumn < 0 || focusColumn < 0) return undefined;
  return {
    minRowIndex: Math.min(anchorRow, focusRow),
    maxRowIndex: Math.max(anchorRow, focusRow),
    minColumnIndex: Math.min(anchorColumn, focusColumn),
    maxColumnIndex: Math.max(anchorColumn, focusColumn),
  };
}

export function rangeCorners(range: GridCellSelectionRange): [CellAddress, CellAddress] {
  return [
    { rowId: range.anchorRowId, columnId: range.anchorColumnId },
    { rowId: range.focusRowId, columnId: range.focusColumnId },
  ];
}

const compareBounds = (a: RangeBounds, b: RangeBounds) =>
  a.minRowIndex - b.minRowIndex ||
  a.minColumnIndex - b.minColumnIndex ||
  a.maxRowIndex - b.maxRowIndex ||
  a.maxColumnIndex - b.maxColumnIndex;

/** What is left of `source` without `excluded`. */
function subtract(source: RangeBounds, excluded: RangeBounds): RangeBounds[] {
  const minRow = Math.max(source.minRowIndex, excluded.minRowIndex);
  const maxRow = Math.min(source.maxRowIndex, excluded.maxRowIndex);
  const minColumn = Math.max(source.minColumnIndex, excluded.minColumnIndex);
  const maxColumn = Math.min(source.maxColumnIndex, excluded.maxColumnIndex);
  if (minRow > maxRow || minColumn > maxColumn) return [source];
  const left: RangeBounds[] = [];
  const middle = { minRowIndex: minRow, maxRowIndex: maxRow };
  if (source.minRowIndex < minRow) left.push({ ...source, maxRowIndex: minRow - 1 });
  if (maxRow < source.maxRowIndex) left.push({ ...source, minRowIndex: maxRow + 1 });
  if (source.minColumnIndex < minColumn) {
    left.push({
      ...middle,
      minColumnIndex: source.minColumnIndex,
      maxColumnIndex: minColumn - 1,
    });
  }
  if (maxColumn < source.maxColumnIndex) {
    left.push({
      ...middle,
      minColumnIndex: maxColumn + 1,
      maxColumnIndex: source.maxColumnIndex,
    });
  }
  return left;
}

/** Two rectangles as one, when they share a whole side. */
function joined(a: RangeBounds, b: RangeBounds): RangeBounds | undefined {
  const rows = a.minRowIndex === b.minRowIndex && a.maxRowIndex === b.maxRowIndex;
  const columns = a.minColumnIndex === b.minColumnIndex && a.maxColumnIndex === b.maxColumnIndex;
  const beside =
    rows &&
    (a.maxColumnIndex + 1 === b.minColumnIndex || b.maxColumnIndex + 1 === a.minColumnIndex);
  const above =
    columns && (a.maxRowIndex + 1 === b.minRowIndex || b.maxRowIndex + 1 === a.minRowIndex);
  if (!beside && !above) return undefined;
  return {
    minRowIndex: Math.min(a.minRowIndex, b.minRowIndex),
    maxRowIndex: Math.max(a.maxRowIndex, b.maxRowIndex),
    minColumnIndex: Math.min(a.minColumnIndex, b.minColumnIndex),
    maxColumnIndex: Math.max(a.maxColumnIndex, b.maxColumnIndex),
  };
}

function joinAll(input: RangeBounds[]): RangeBounds[] {
  const result = input.slice();
  for (let i = 0; i < result.length; i += 1) {
    for (let j = i + 1; j < result.length; j += 1) {
      const one = joined(result[i]!, result[j]!);
      if (one === undefined) continue;
      result.splice(j, 1);
      result[i] = one;
      i = -1;
      break;
    }
  }
  return result.sort(compareBounds);
}

/**
 * The selected cells as rectangles that do not overlap, from ranges that add to or take from
 * them in order. A range with a corner that is not shown counts for nothing.
 */
export function selectionBounds(
  ranges: GridCellSelectionState,
  rows: Pick<RowView, "positionOf">,
  columnIds: readonly string[],
): RangeBounds[] {
  let selected: RangeBounds[] = [];
  for (const range of ranges) {
    const [anchor, focus] = rangeCorners(range);
    const bounds = boundsBetween(anchor, focus, rows, columnIds);
    if (bounds === undefined) continue;
    if (range.operation === "exclude") {
      selected = joinAll(selected.flatMap((entry) => subtract(entry, bounds)));
      continue;
    }
    let pieces = [bounds];
    for (const existing of selected) {
      pieces = pieces.flatMap((piece) => subtract(piece, existing));
    }
    if (pieces.length > 0) selected = joinAll([...selected, ...pieces]);
  }
  return selected.sort(compareBounds);
}

export function isSelectedAt(
  bounds: readonly RangeBounds[],
  rowIndex: number,
  columnIndex: number,
): boolean {
  for (const entry of bounds) {
    if (
      rowIndex >= entry.minRowIndex &&
      rowIndex <= entry.maxRowIndex &&
      columnIndex >= entry.minColumnIndex &&
      columnIndex <= entry.maxColumnIndex
    ) {
      return true;
    }
  }
  return false;
}

export function cellCount(bounds: readonly RangeBounds[]): number {
  let count = 0;
  for (const entry of bounds) {
    count +=
      (entry.maxRowIndex - entry.minRowIndex + 1) *
      (entry.maxColumnIndex - entry.minColumnIndex + 1);
  }
  return count;
}

/** The last range moved to another free corner; the ranges before it stay. */
export function moveFocusCorner(
  ranges: GridCellSelectionState,
  to: CellAddress,
): GridCellSelectionState {
  const active = ranges.at(-1);
  if (active === undefined) return ranges;
  return [...ranges.slice(0, -1), { ...active, focusRowId: to.rowId, focusColumnId: to.columnId }];
}

export function rangeAt(cell: CellAddress): GridCellSelectionRange {
  return {
    anchorRowId: cell.rowId,
    anchorColumnId: cell.columnId,
    focusRowId: cell.rowId,
    focusColumnId: cell.columnId,
  };
}

/**
 * The ranges after a mouse press on a cell: Shift moves the free corner of the last range,
 * Ctrl or Cmd adds one, or takes the cell out when it is selected.
 */
export function pressCell(
  ranges: GridCellSelectionState,
  cell: CellAddress,
  { shift, multi, selected }: { shift: boolean; multi: boolean; selected: boolean },
): GridCellSelectionState {
  if (shift && ranges.length > 0) return moveFocusCorner(ranges, cell);
  const range: GridCellSelectionRange = {
    ...rangeAt(cell),
    ...(multi && selected ? { operation: "exclude" as const } : {}),
  };
  return multi ? [...ranges, range] : [range];
}
