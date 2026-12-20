import type { RangeBounds } from "./range.js";

/** Position of a cell in the current visual orders. */
export interface CellPosition {
  rowIndex: number;
  columnIndex: number;
}

/**
 * The cells a drag from `source` to `pointer` would fill, without the source
 * itself. A fill follows one axis: the one the pointer left the source by the
 * most cells on, vertical on a tie. Null while the pointer is on the source.
 */
export function fillTarget(source: RangeBounds, pointer: CellPosition): RangeBounds | null {
  const down = pointer.rowIndex - source.maxRowIndex;
  const up = source.minRowIndex - pointer.rowIndex;
  const right = pointer.columnIndex - source.maxColumnIndex;
  const left = source.minColumnIndex - pointer.columnIndex;
  const furthest = Math.max(down, up, right, left);
  if (furthest <= 0) return null;
  if (furthest === down) {
    return { ...source, minRowIndex: source.maxRowIndex + 1, maxRowIndex: pointer.rowIndex };
  }
  if (furthest === up) {
    return { ...source, minRowIndex: pointer.rowIndex, maxRowIndex: source.minRowIndex - 1 };
  }
  if (furthest === right) {
    return {
      ...source,
      minColumnIndex: source.maxColumnIndex + 1,
      maxColumnIndex: pointer.columnIndex,
    };
  }
  return {
    ...source,
    minColumnIndex: pointer.columnIndex,
    maxColumnIndex: source.minColumnIndex - 1,
  };
}

function wrap(index: number, min: number, max: number): number {
  const size = max - min + 1;
  return min + ((((index - min) % size) + size) % size);
}

/**
 * The source cell whose value belongs in `target`. The source repeats as tiles
 * in every direction, so filling up or left continues the pattern backwards.
 */
export function fillSourceCell(source: RangeBounds, target: CellPosition): CellPosition {
  return {
    rowIndex: wrap(target.rowIndex, source.minRowIndex, source.maxRowIndex),
    columnIndex: wrap(target.columnIndex, source.minColumnIndex, source.maxColumnIndex),
  };
}
