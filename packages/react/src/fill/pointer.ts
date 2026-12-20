import type { CellPosition } from "@gridly/core";

/** Distance from the edge of the visible cells where a drag starts scrolling. */
const EDGE = 24;

/** Fastest scroll step per 1/60 s, in pixels. */
const MAX_STEP = 120;

export interface GridElements {
  container: HTMLElement;
  header: HTMLElement | null;
  body: HTMLTableSectionElement;
}

export interface Point {
  x: number;
  y: number;
}

interface Area {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The part of the container that shows data cells: below a sticky header, without scrollbars. */
function visibleArea({ container, header }: GridElements): Area {
  const rect = container.getBoundingClientRect();
  const left = rect.left + container.clientLeft;
  const top = rect.top + container.clientTop;
  const headerIsSticky = header !== null && getComputedStyle(header).position === "sticky";
  return {
    left,
    right: left + container.clientWidth,
    top: top + (headerIsSticky ? header.getBoundingClientRect().height : 0),
    bottom: top + container.clientHeight,
  };
}

/** Distance from a value to an interval; 0 inside it. */
function distance(value: number, start: number, end: number): number {
  return Math.max(start - value, value - end, 0);
}

function nearest<T extends Element>(
  elements: Iterable<T>,
  measure: (rect: DOMRect) => number,
): T | null {
  let best: T | null = null;
  let bestDistance = Infinity;
  for (const element of elements) {
    const current = measure(element.getBoundingClientRect());
    if (current < bestDistance) {
      best = element;
      bestDistance = current;
    }
    if (bestDistance === 0) break;
  }
  return best;
}

/**
 * The visible cell closest to the pointer, which may be outside the grid.
 * Measures the mounted rows instead of using `elementFromPoint`, so headers
 * and anything else on top of the grid do not get in the way.
 */
export function cellAtPoint(elements: GridElements, point: Point): CellPosition | null {
  const area = visibleArea(elements);
  const x = Math.min(Math.max(point.x, area.left), area.right - 1);
  const y = Math.min(Math.max(point.y, area.top), area.bottom - 1);
  const rows = Array.from(elements.body.rows).filter((row) => row.dataset.index !== undefined);
  const row = nearest(rows, (rect) => distance(y, rect.top, rect.bottom - 1));
  if (row === null) return null;
  const cell = nearest(row.cells, (rect) => distance(x, rect.left, rect.right - 1));
  if (cell === null) return null;
  return { rowIndex: Number(row.dataset.index), columnIndex: cell.cellIndex };
}

function step(value: number, start: number, end: number): number {
  const before = start + EDGE - value;
  const after = value - (end - EDGE);
  const depth = Math.max(before, after);
  if (depth <= 0) return 0;
  const size = Math.min(MAX_STEP, Math.ceil(2 + (depth * depth) / 200));
  return before > after ? -size : size;
}

/** How far to scroll per 1/60 s; grows the further the pointer is past the edge. */
export function edgeScroll(elements: GridElements, point: Point): Point {
  const area = visibleArea(elements);
  return { x: step(point.x, area.left, area.right), y: step(point.y, area.top, area.bottom) };
}
