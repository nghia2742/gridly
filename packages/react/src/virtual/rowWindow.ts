import { flushSync } from "react-dom";
import { createOffsets, mountedIndexes, visibleRange, type Offsets } from "./offsets.js";
import {
  EDGE,
  JUMP,
  MAX_HEIGHT,
  offsetOf,
  placed,
  recentred,
  scrolled,
  type Reach,
  type Scroll,
} from "./scale.js";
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

/** Longest time without a scroll event after which the position is recentred. */
const IDLE = 200;

/** Frames a jump to a row keeps correcting itself while rows are measured. */
const SETTLE_FRAMES = 20;

/** How long a turn of the wheel can still explain how far a scroll goes. */
const WHEEL_MS = 500;

/** What a wheel that counts in lines scrolls per line, at the most. */
const LINE = 40;

/** How long a cell that was scrolled to is kept in view while rows around it are measured. */
const AIM_MS = 1000;

/**
 * Which rows are mounted and where. One per grid; it holds the measured heights by row, the
 * scroll position and the size of the view, and asks for a render when the rows to mount change.
 */
export function createRowWindow(initialHeight: number, render: () => void) {
  let options: RowWindowOptions;
  let element: HTMLElement | null = null;
  let height = initialHeight;
  let width = 0;
  let scroll: Scroll = { top: 0, shift: 0 };
  let backward = false;
  let offsets: Offsets = createOffsets(0, 0);
  let layout: readonly unknown[] = [];
  let range: { startIndex: number; endIndex: number } | null = null;
  /** Heights that differ from the estimate, by row key. */
  const measured = new Map<string, Measured>();
  const seen = new WeakSet<Element>();
  let rows: ResizeObserver | null = null;
  let idle: ReturnType<typeof setTimeout> | undefined;
  let settling = 0;
  /** The last element attached to, and how far it was scrolled sideways. */
  let known: HTMLElement | null = null;
  let left = 0;
  /** What the wheel turned lately, in pixels. */
  let turns: { at: number; by: number }[] = [];
  /** An offset the scrollbar has to be moved to, once the rows are rendered. */
  let thumb: number | null = null;
  let aim: { again: () => void; until: number } | null = null;

  const excess = () => Math.max(0, offsets.total - MAX_HEIGHT);
  const reach = (): Reach => ({
    // Read only when it matters: it asks the browser for a layout.
    maxTop: element === null ? 0 : Math.max(0, element.scrollHeight - element.clientHeight),
    excess: excess(),
  });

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
    const before = excess();
    const offset = offsetOf(scroll);
    rebuild();
    // Far more or fewer rows, as when a filter is cleared: the same offset is elsewhere now.
    if (element !== null && excess() > 0 && Math.abs(excess() - before) > EDGE) thumb = offset;
  };

  /** The rows to mount, where each stands, and the height they stand in. */
  const compute = () => {
    const max = excess();
    if (scroll.shift > max) scroll = { top: scroll.top, shift: max };
    const total = offsets.total - max;
    range = visibleRange(offsets, offsetOf(scroll), height);
    if (range === null) return { items: [] as RowItem[], total, range };
    const { count, overscan, pinned } = options;
    const items: RowItem[] = mountedIndexes(range, overscan, count, pinned).map((index) => ({
      index,
      start: offsets.startOf(index),
      size: offsets.sizeOf(index),
    }));
    if (max > 0) place(items, total, range, overscan);
    return { items, total, range };
  };

  /** Below the cap nothing moves; above it, pinned rows far away are kept inside the area. */
  const place = (
    items: RowItem[],
    total: number,
    shown: { startIndex: number; endIndex: number },
    overscan: number,
  ) => {
    const first = items.findIndex((item) => item.index >= shown.startIndex - overscan);
    for (const item of items) item.start = Math.max(0, item.start - scroll.shift);
    for (let at = first - 1; at >= 0; at -= 1) {
      const item = items[at]!;
      item.start = Math.max(0, Math.min(item.start, items[at + 1]!.start - item.size));
    }
    let after = 0;
    for (let at = items.length - 1; at >= 0; at -= 1) {
      const item = items[at]!;
      if (item.index <= shown.endIndex + overscan) break;
      after += item.size;
      item.start = Math.min(item.start, total - after);
    }
    for (let at = 1; at < items.length; at += 1) {
      const above = items[at - 1]!;
      items[at]!.start = Math.max(items[at]!.start, above.start + above.size);
    }
  };

  /** Whether another range of rows is in view than the one rendered. */
  const moved = (before: Scroll): boolean => {
    const next = visibleRange(offsets, offsetOf(scroll), height);
    return (
      before.shift !== scroll.shift ||
      next?.startIndex !== range?.startIndex ||
      next?.endIndex !== range?.endIndex
    );
  };

  const write = (top: number) => {
    if (element === null) return;
    if (typeof element.scrollTo === "function") element.scrollTo({ top });
    else element.scrollTop = top;
  };

  /** Scrolls so that this offset among all rows is at the top of the view. */
  const scrollToOffset = (offset: number) => {
    const next = excess() > 0 ? placed(offset, reach()) : { top: Math.max(0, offset), shift: 0 };
    backward = next.top + next.shift < offsetOf(scroll);
    scroll = next;
    write(next.top);
    // The browser can round or clamp what was written.
    if (element !== null) scroll = { top: element.scrollTop, shift: next.shift };
  };

  const recentre = () => {
    const next = recentred(scroll, reach());
    if (next === undefined) return;
    scrollToOffset(offsetOf(scroll));
    render();
  };

  /** After a commit, when the element has the height of the rows. */
  const sync = () => {
    if (thumb === null || element === null) return;
    const before = scroll;
    scrollToOffset(thumb);
    thumb = null;
    if (moved(before)) render();
  };

  /** How far the wheel can have scrolled lately, beyond what any scroll may. */
  const wheeled = () => {
    const since = Date.now() - WHEEL_MS;
    turns = turns.filter((turn) => turn.at > since);
    return turns.reduce((sum, turn) => sum + turn.by, 0);
  };

  const onWheel = (event: WheelEvent) => {
    // In this order: Firefox answers in pixels when the distance is read before the mode.
    const { deltaMode, deltaY } = event;
    const unit = deltaMode === 1 ? LINE : deltaMode === 2 ? height : 1;
    turns.push({ at: Date.now(), by: Math.abs(deltaY) * unit });
    aim = null;
  };
  /** A press, also on the scrollbar, ends what the wheel did. */
  const onPress = () => {
    turns = [];
    aim = null;
  };

  const onScroll = () => {
    if (element === null) return;
    const before = scroll;
    const top = element.scrollTop;
    left = element.scrollLeft;
    if (excess() > 0) {
      const room = reach();
      const wheel = wheeled();
      // Scrolling, not a drag of the scrollbar: no further than a scroll or the wheel goes.
      const scrolling = Math.abs(top - before.top) <= JUMP + wheel;
      scroll = scrolled(before, top, room, scrolling);
      // Make room before an end of the element is met.
      if (top !== before.top && scrolling) {
        if (recentred(scroll, room) !== undefined) scrollToOffset(offsetOf(scroll));
      }
    } else scroll = { top, shift: 0 };
    // Our own write reports itself too.
    if (top !== before.top) {
      backward = offsetOf(scroll) < offsetOf(before);
      settling += 1;
    }
    if (excess() > 0) {
      clearTimeout(idle);
      idle = setTimeout(recentre, IDLE);
    }
    if (moved(before)) flushSync(render);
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
    const offset = offsetOf(scroll);
    const above = first ? start < offset : start + before <= offset && !backward;
    offsets.setSize(position, size);
    if (above) {
      const top = scroll.top + size - before;
      write(top);
      if (element !== null) scroll = { top: element.scrollTop, shift: scroll.shift };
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
      if (!changed) return;
      if (aim !== null && Date.now() < aim.until) {
        // Before the frame is painted, so the way to the cell is not seen.
        flushSync(render);
        aim?.again();
      } else render();
    });
    rows.observe(node, { box: "border-box" });
  };

  const attach = (node: HTMLElement) => {
    element = node;
    // Another element, or one the browser scrolled meanwhile, gets the old position. The same
    // one unmoved, as after React's Activity, keeps the shift too.
    const first = known === null;
    const unmoved = node === known && node.scrollTop === scroll.top;
    known = node;
    if (first) scroll = { top: node.scrollTop, shift: 0 };
    else if (!unmoved) {
      const offset = offsetOf(scroll);
      node.scrollLeft = left;
      scroll = { top: node.scrollTop, shift: 0 };
      scrollToOffset(offset);
      render();
    }
    node.addEventListener("wheel", onWheel, { passive: true });
    node.addEventListener("pointerdown", onPress, { passive: true });
    const stop = observeViewport(node, onScroll, onResize);
    return () => {
      stop();
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("pointerdown", onPress);
      clearTimeout(idle);
      settling += 1;
      aim = null;
      element = null;
    };
  };

  /** The offset that shows a row at this place of the view. */
  const offsetFor = (index: number, align: "start" | "center" | "end"): number => {
    const start = offsets.startOf(index);
    const size = offsets.sizeOf(index);
    const max = Math.max(0, reach().maxTop + excess());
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
      const offset = offsetOf(scroll);
      if (start + offsets.sizeOf(index) >= offset + height) edge = "end";
      else if (start <= offset) edge = "start";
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
      if (Math.abs(wanted - offsetOf(scroll)) > 1) {
        scrollToOffset(wanted);
        render();
        still = 0;
      } else still += 1;
      frames += 1;
      if (still < 2 && frames < SETTLE_FRAMES) view?.requestAnimationFrame(settle);
    };
    view?.requestAnimationFrame(settle);
  };

  /**
   * Above the cap a row far from the view does not stand where it is among all rows, so scrolling
   * by its box would go elsewhere. Scrolls such a row into view and says so; `chrome` is the
   * height the header and other fixed parts cover.
   */
  const reveal = (position: number, chrome: number): boolean => {
    if (element === null || excess() === 0 || range === null) return false;
    const { overscan } = options;
    if (position >= range.startIndex - overscan && position <= range.endIndex + overscan) {
      return false;
    }
    const start = offsets.startOf(position);
    const view = Math.max(0, height - chrome);
    scrollToOffset(start < offsetOf(scroll) ? start : start + offsets.sizeOf(position) - view);
    render();
    return true;
  };

  return {
    update,
    compute,
    attach,
    sync,
    /** Runs `again` whenever rows are measured shortly after, until the user scrolls or presses. */
    follow: (again: () => void) => {
      aim = { again, until: Date.now() + AIM_MS };
    },
    measure,
    scrollToIndex,
    reveal,
    height: () => height,
    capped: () => excess() > 0,
    /** Rows got new IDs; their heights stay theirs. */
    rename: (ids: ReadonlyMap<string, string>) => {
      for (const entry of measured.values()) entry.id = ids.get(entry.id) ?? entry.id;
    },
    /** Another list, from its top. Heights seen at a position say nothing about its rows. */
    restart: () => {
      for (const entry of measured.values()) entry.position = -1;
      layout = [];
      thumb = null;
      aim = null;
      // Known at once: the scroll event comes later, and rows can arrive before it.
      scrollToOffset(0);
      render();
    },
  };
}
