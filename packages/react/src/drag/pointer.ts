import type { CellPosition } from "@niano/gridly-core";
import { stickyHeight } from "../focus/domFocus.js";

/** Distance from the edge of the visible cells where a drag starts scrolling. */
const EDGE = 24;

/** Pointer travel towards an edge that shows the user wants to go there, in pixels. */
const INTENT = 12;

/** Fastest scroll step per 1/60 s, in pixels. */
const MAX_STEP = 120;

export interface GridElements {
  container: HTMLElement;
  header: HTMLElement | null;
  body: HTMLTableSectionElement;
  /** The totals row. */
  footer?: HTMLElement | null;
  /** Height of the find bar, which stays in view above the header. */
  barHeight?: number;
  /**
   * Index of the loaded row to take for a position whose row is not loaded. Without it, or when
   * it returns undefined, there is no cell at such a place.
   */
  rowIndexAt?: (position: number) => number | undefined;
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

/** The part of the container that shows data cells: between the find bar with a sticky header and the totals row, without scrollbars. */
function visibleArea({ container, header, footer = null, barHeight = 0 }: GridElements): Area {
  const rect = container.getBoundingClientRect();
  const left = rect.left + container.clientLeft;
  const top = rect.top + container.clientTop;
  return {
    left,
    right: left + container.clientWidth,
    top: top + barHeight + stickyHeight(header),
    bottom: top + container.clientHeight - stickyHeight(footer),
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
  // A row that is not loaded has only a position, and no cells to point at.
  const rows = Array.from(elements.body.rows).filter(
    ({ dataset }) => dataset.index !== undefined || dataset.position !== undefined,
  );
  const pointed = nearest(rows, (rect) => distance(y, rect.top, rect.bottom - 1));
  const isLoaded = pointed?.dataset.index !== undefined;
  const rowIndex = isLoaded
    ? Number(pointed.dataset.index)
    : pointed === null
      ? undefined
      : elements.rowIndexAt?.(Number(pointed.dataset.position));
  // Every row has its cells at the same places, so any loaded one tells the column.
  const row = isLoaded ? pointed : rows.find(({ dataset }) => dataset.index !== undefined);
  if (row === undefined || rowIndex === undefined) return null;
  // Pinned cells come first: they cover the cells that scroll under them.
  const cells = Array.from(row.cells)
    .filter((cell) => !cell.matches(".gridly-spacer, .gridly-select-cell"))
    .sort(
      (a, b) => Number(b.dataset.pinned !== undefined) - Number(a.dataset.pinned !== undefined),
    );
  const cell = nearest(cells, (rect) => distance(x, rect.left, rect.right - 1));
  if (cell === null) return null;
  // Columns left out of the DOM make the position in the row useless as an index.
  const columnIndex = cell.dataset.columnIndex;
  return {
    rowIndex,
    columnIndex: columnIndex === undefined ? cell.cellIndex : Number(columnIndex),
  };
}

/** Scroll step along one axis; `moved` is the pointer travel since the drag began. */
function step(value: number, moved: number, start: number, end: number): number {
  // Inside the grid only a real move towards the edge counts, so dragging
  // sideways along the last visible row does not scroll down.
  const before = value < start || moved <= -INTENT ? start + EDGE - value : 0;
  const after = value > end || moved >= INTENT ? value - (end - EDGE) : 0;
  const depth = Math.max(before, after);
  if (depth <= 0) return 0;
  const size = Math.min(MAX_STEP, Math.ceil(2 + (depth * depth) / 200));
  return before > after ? -size : size;
}

/** How far to scroll per 1/60 s; grows the further the pointer is past the edge. */
export function edgeScroll(elements: GridElements, origin: Point, point: Point): Point {
  const area = visibleArea(elements);
  return {
    x: step(point.x, point.x - origin.x, area.left, area.right),
    y: step(point.y, point.y - origin.y, area.top, area.bottom),
  };
}

/** Like `edgeScroll` for a dragged column: only sideways, between the pinned columns. */
export function columnEdgeScroll(
  { container }: GridElements,
  pinnedWidth: { left: number; right: number },
  origin: Point,
  point: Point,
): Point {
  const left = container.getBoundingClientRect().left + container.clientLeft;
  const start = left + pinnedWidth.left;
  const end = left + container.clientWidth - pinnedWidth.right;
  return { x: step(point.x, point.x - origin.x, start, end), y: 0 };
}

/** Duration of the frame that scroll steps are defined for, in milliseconds. */
const FRAME = 1000 / 60;

/** Longest time between two frames that still counts towards scrolling. */
const MAX_PAUSE = 50;

/**
 * Scrolls the grid on every animation frame while the pointer is near or
 * beyond its edge. `getPoint` returns null while the drag has not started.
 * `onFrame` runs after each step and says whether the pointer is at an edge.
 * `getScroll` replaces the default scroll in both directions.
 * Returns the function that stops it.
 */
export function startEdgeScroll(
  elements: GridElements,
  view: Window,
  origin: Point,
  getPoint: () => Point | null,
  onFrame: (atEdge: boolean) => void,
  getScroll = (from: Point, to: Point) => edgeScroll(elements, from, to),
): () => void {
  let frame = 0;
  let lastTick = view.performance.now();
  const tick = (now: number) => {
    frame = view.requestAnimationFrame(tick);
    // Same speed on every display; a long pause must not cause a jump. A frame can be stamped
    // with a time before the drag began, and that must not scroll the other way.
    const frames = Math.max(0, Math.min(now - lastTick, MAX_PAUSE)) / FRAME;
    lastTick = now;
    const point = getPoint();
    if (point === null) return;
    const scroll = getScroll(origin, point);
    if (scroll.y !== 0) elements.container.scrollTop += scroll.y * frames;
    if (scroll.x !== 0) elements.container.scrollLeft += scroll.x * frames;
    onFrame(scroll.x !== 0 || scroll.y !== 0);
  };
  frame = view.requestAnimationFrame(tick);
  return () => view.cancelAnimationFrame(frame);
}
