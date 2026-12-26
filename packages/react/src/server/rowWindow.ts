import type { ServerView } from "./types.js";

/**
 * Where the loaded rows stand among all rows of the server. The table only holds loaded rows,
 * counted by *index*; *position* counts every row the grid shows, loaded or not. Added rows
 * stand after the last row: the server does not know them, so they have no place in its order.
 */
export interface RowWindow {
  /** IDs of the loaded rows, in display order. */
  rowIds: readonly string[];
  /** Rows the grid shows, loaded or not. */
  count: number;
  /** False until the first rows of this sort and filter arrived. */
  known: boolean;
  /** Whether every row is loaded. */
  complete: boolean;
  /** Index of the row at a position; undefined when it is not loaded. */
  indexAt: (position: number) => number | undefined;
  positionOf: (index: number) => number;
  /** Whether every row between two loaded ones is loaded too. */
  isWhole: (from: number, to: number) => boolean;
  /** First and last index of the loaded rows around one that follow each other directly. */
  runOf: (index: number) => { first: number; last: number };
  /** Place on the server of a position, which skips the rows deleted in the draft. */
  serverPosition: (position: number) => number;
  /** The opposite of `serverPosition`; null when there is no row. */
  positionAt: (serverPosition: number) => number | null;
}

export function buildRowWindow(
  view: ServerView,
  /** Every row the grid has data for, shown or not. */
  dataIds: readonly string[],
  /** Whether a row is in the form's original data; undefined without a form. */
  hasOriginal: ((rowId: string) => boolean) | undefined,
): RowWindow {
  const known = view.rowCount !== null;
  const available = new Set(dataIds);
  const rowIds: string[] = [];
  const positions: number[] = [];
  const deleted: number[] = [];
  if (known) {
    view.ids.forEach((id, index) => {
      const position = view.positions[index] ?? 0;
      if (available.delete(id)) {
        rowIds.push(id);
        positions.push(position - deleted.length);
      } else if (hasOriginal?.(id) === true) deleted.push(position);
      // Otherwise the form has not taken the row over yet: not loaded, for now.
    });
  }
  let count = (view.rowCount ?? 0) - deleted.length;
  if (known && hasOriginal !== undefined) {
    for (const id of dataIds) {
      if (!available.has(id) || hasOriginal(id)) continue;
      rowIds.push(id);
      positions.push(count);
      count += 1;
    }
  }

  const positionOf = (index: number) => positions[index] ?? index;
  const isWhole = (from: number, to: number) =>
    Math.abs(positionOf(to) - positionOf(from)) === Math.abs(to - from);
  /** The furthest index from `start` that is still connected to it. Gaps only add distance. */
  const reach = (start: number, end: number) => {
    let near = start;
    let far = end;
    while (near !== far) {
      const middle = far > near ? Math.ceil((near + far) / 2) : Math.floor((near + far) / 2);
      if (isWhole(start, middle)) near = middle;
      else far = middle + (far > near ? -1 : 1);
    }
    return near;
  };
  return {
    rowIds,
    count,
    known,
    complete: known && rowIds.length === count,
    indexAt: (position) => {
      let low = 0;
      let high = positions.length - 1;
      while (low <= high) {
        const middle = (low + high) >> 1;
        const found = positions[middle] ?? 0;
        if (found === position) return middle;
        if (found < position) low = middle + 1;
        else high = middle - 1;
      }
      return undefined;
    },
    positionOf,
    isWhole,
    runOf: (index) => ({ first: reach(index, 0), last: reach(index, rowIds.length - 1) }),
    serverPosition: (position) => {
      let place = position;
      for (const gone of deleted) {
        if (gone > place) break;
        place += 1;
      }
      return place;
    },
    positionAt: (place) =>
      count === 0
        ? null
        : Math.min(count - 1, place - deleted.filter((position) => position < place).length),
  };
}
