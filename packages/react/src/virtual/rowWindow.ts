import { flushSync } from "react-dom";
import { createOffsets, mountedIndexes, visibleRange, type Offsets } from "./offsets.js";
import { observeViewport } from "./viewport.js";

/** A row to mount: `start` is where it stands in the element, `index` among all rows. */
export interface RowItem {
  index: number;
  start: number;
  size: number;
}

export interface RowWindowOptions {
  count: number;
  rowHeight: number;
  overscan: number;
  /** Rows that stay mounted outside the view. */
  pinned: readonly number[];
  /** Changes when rows change places: measured heights then follow their rows. */
  layout: readonly unknown[];
  /** The row of an element, by the attributes on it. */
  rowOf: (element: HTMLElement) => { id: string; key: string; position: number } | undefined;
  /** Where a row stands now; -1 when it is not shown. */
  positionOf: (id: string) => number;
  /** Whether no loaded row is at a position, so that a height seen there still counts. */
  isUnloaded: (position: number) => boolean;
}

export type ScrollAlign = "auto" | "center";

interface Measured {
  id: string;
  /** Where the row was last; -1 when that says nothing any more. */
  position: number;
  size: number;
}

/** Frames a jump to a row keeps correcting itself while rows are measured. */
const SETTLE_FRAMES = 20;

/**
 * Which rows are mounted and where. One per grid; it holds the measured heights by row, the
 * scroll position and the size of the view, and asks for a render when the rows to mount change.
 */
export function createRowWindow(initialHeight: number, render: () => void) {
  let options: RowWindowOptions;
  let element: HTMLElement | null = null;
  let height = initialHeight;
  let width = 0;
  let scroll = 0;
  let backward = false;
  let offsets: Offsets = createOffsets(0, 0);
  let layout: readonly unknown[] = [];
  let range: { startIndex: number; endIndex: number } | null = null;
  /** Heights that differ from the estimate, by row key. */
  const measured = new Map<string, Measured>();
  const seen = new WeakSet<Element>();
  let rows: ResizeObserver | null = null;
  let settling = 0;

  const rebuild = () => {
    offsets = createOffsets(options.count, options.rowHeight);
    for (const entry of measured.values()) {
      const position = options.positionOf(entry.id);
      if (position !== -1) entry.position = position;
      else if (entry.position === -1 || !options.isUnloaded(entry.position)) continue;
      offsets.setSize(entry.position, entry.size);
    }
  };

  const update = (next: RowWindowOptions) => {
    options = next;
    const key = [next.count, next.rowHeight, ...next.layout];
    if (key.length === layout.length && key.every((value, at) => Object.is(value, layout[at]))) {
      return;
    }
    layout = key;
    rebuild();
  };

  /** The rows to mount, where each stands, and the height they stand in. */
  const compute = () => {
    const total = offsets.total;
    range = visibleRange(offsets, scroll, height);
    if (range === null) return { items: [] as RowItem[], total, range };
    const { count, overscan, pinned } = options;
    const items: RowItem[] = mountedIndexes(range, overscan, count, pinned).map((index) => ({
      index,
      start: offsets.startOf(index),
      size: offsets.sizeOf(index),
    }));
    return { items, total, range };
  };

  /** Whether another range of rows is in view than the one rendered. */
  const moved = (): boolean => {
    const next = visibleRange(offsets, scroll, height);
    return next?.startIndex !== range?.startIndex || next?.endIndex !== range?.endIndex;
  };

  const write = (top: number) => {
    if (element === null) return;
    if (typeof element.scrollTo === "function") element.scrollTo({ top });
    else element.scrollTop = top;
  };

  const scrollToOffset = (offset: number) => {
    const next = Math.max(0, offset);
    backward = next < scroll;
    scroll = next;
    write(next);
    // The browser can round or clamp what was written.
    if (element !== null) scroll = element.scrollTop;
  };

  const onScroll = () => {
    if (element === null) return;
    const top = element.scrollTop;
    // Our own write reports itself too.
    if (top !== scroll) {
      backward = top < scroll;
      settling += 1;
    }
    scroll = top;
    if (moved()) flushSync(render);
  };

  const onResize = () => {
    if (element === null) return;
    const { clientWidth, clientHeight } = element;
    if (clientHeight === height && clientWidth === width) return;
    height = clientHeight;
    width = clientWidth;
    render();
  };

  /** Records the height of a mounted row; true when rows moved. */
  const resize = (node: HTMLElement, blockSize: number): boolean => {
    const row = options.rowOf(node);
    if (row === undefined || row.position < 0 || row.position >= offsets.count) return false;
    const { id, key, position } = row;
    const size = Math.round(blockSize) || options.rowHeight;
    const first = !seen.has(node) && !measured.has(key);
    seen.add(node);
    const before = offsets.sizeOf(position);
    if (size === options.rowHeight) measured.delete(key);
    else measured.set(key, { id, position, size });
    if (size === before) return false;
    // A row above the view that changes height must not move what is in view.
    const start = offsets.startOf(position);
    const above = first ? start < scroll : start + before <= scroll && !backward;
    offsets.setSize(position, size);
    if (above) {
      write(scroll + size - before);
      if (element !== null) scroll = element.scrollTop;
    }
    return true;
  };

  /** Ref of every mounted row. */
  const measure = (node: HTMLElement | null) => {
    if (node === null) return;
    const view = node.ownerDocument.defaultView;
    if (view?.ResizeObserver === undefined) {
      if (resize(node, node.offsetHeight)) queueMicrotask(render);
      return;
    }
    rows ??= new view.ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const target = entry.target as HTMLElement;
        if (!target.isConnected) {
          rows?.unobserve(target);
          continue;
        }
        const box = entry.borderBoxSize?.[0];
        if (resize(target, box ? box.blockSize : target.offsetHeight)) changed = true;
      }
      if (changed) render();
    });
    rows.observe(node, { box: "border-box" });
  };

  const attach = (node: HTMLElement) => {
    element = node;
    scroll = node.scrollTop;
    const stop = observeViewport(node, onScroll, onResize);
    return () => {
      stop();
      settling += 1;
      element = null;
    };
  };

  /** The offset that shows a row at this place of the view. */
  const offsetFor = (index: number, align: "start" | "center" | "end"): number => {
    const start = offsets.startOf(index);
    const size = offsets.sizeOf(index);
    const max = element === null ? 0 : Math.max(0, element.scrollHeight - element.clientHeight);
    const wanted =
      align === "center"
        ? start + (size - height) / 2
        : align === "start"
          ? start
          : index === offsets.count - 1
            ? max
            : start + size - height;
    return Math.max(0, Math.min(max, wanted));
  };

  /** Scrolls a row into view, or to its middle, also while rows on the way are measured. */
  const scrollToIndex = (position: number, align: ScrollAlign = "auto") => {
    if (element === null || offsets.count === 0) return;
    const index = Math.max(0, Math.min(position, offsets.count - 1));
    let edge: "start" | "center" | "end" = "center";
    if (align === "auto") {
      const start = offsets.startOf(index);
      if (start + offsets.sizeOf(index) >= scroll + height) edge = "end";
      else if (start <= scroll) edge = "start";
      else return;
    }
    scrollToOffset(offsetFor(index, edge));
    render();
    const view = element.ownerDocument.defaultView;
    // A scroll by someone else ends it.
    const run = (settling += 1);
    let frames = 0;
    let still = 0;
    const settle = () => {
      if (run !== settling || element === null || index >= offsets.count) return;
      const wanted = offsetFor(index, edge);
      if (Math.abs(wanted - scroll) > 1) {
        scrollToOffset(wanted);
        render();
        still = 0;
      } else still += 1;
      frames += 1;
      if (still < 2 && frames < SETTLE_FRAMES) view?.requestAnimationFrame(settle);
    };
    view?.requestAnimationFrame(settle);
  };

  return {
    update,
    compute,
    attach,
    measure,
    scrollToIndex,
    height: () => height,
    /** Rows got new IDs; their heights stay theirs. */
    rename: (ids: ReadonlyMap<string, string>) => {
      for (const entry of measured.values()) entry.id = ids.get(entry.id) ?? entry.id;
    },
    /** Another list: heights seen at a position say nothing about the rows that will be there. */
    forgetPositions: () => {
      for (const entry of measured.values()) entry.position = -1;
      layout = [];
    },
  };
}
