import { useEffect, useRef, useState, type DependencyList, type PointerEvent } from "react";
import {
  columnEdgeScroll,
  startEdgeScroll,
  type GridElements,
  type Point,
} from "../drag/pointer.js";

/** Pointer travel before a press on a header counts as a drag, in pixels. */
const DRAG_THRESHOLD = 5;

export interface ColumnDragOptions {
  columnId: string;
  /** Columns it can change places with, itself included, in display order. */
  group: readonly string[];
  /** The header cell of a column; null while it is not rendered. */
  getCell: (columnId: string) => HTMLElement | null;
  /** Widths covered by pinned columns, or null when the group itself is pinned. */
  pinnedWidth: { left: number; right: number } | null;
  /** Called on release with the column whose place the dragged one takes. */
  onDrop: (targetId: string) => void;
}

export interface ColumnDrag {
  columnId: string;
  /** Column whose place the dragged one would take; null when it would not move. */
  targetId: string | null;
  /** The edge of the target where the dragged column would land. */
  side: "left" | "right";
}

/**
 * Keeps the click that follows a drag from sorting the column. After Escape the
 * button is still held, so the click only comes with a later release.
 */
function swallowClick(view: Window, released: boolean): void {
  const listeners = new AbortController();
  const { signal } = listeners;
  const stop = () => listeners.abort();
  // The browser sends the click right after the release, before any timer.
  const stopSoon = () => view.setTimeout(stop);
  view.addEventListener(
    "click",
    (event) => {
      // From the keyboard or a script. After a cancelled drag the release can
      // happen where the page does not hear about it, so this may be much later.
      if (event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
      stop();
    },
    { signal, capture: true },
  );
  if (released) {
    stopSoon();
    return;
  }
  view.addEventListener("pointerup", stopSoon, { signal, capture: true });
  view.addEventListener("pointerdown", stop, { signal, capture: true });
}

/**
 * Pointer drag of a column header. The columns stay where they are until the
 * pointer is released; Escape, a cancelled pointer, the window losing focus,
 * and any change of `cancelOn` end the drag without moving anything.
 *
 * Touch is left alone, because swiping over the header scrolls the grid.
 */
export function useColumnDrag(getElements: () => GridElements | null, cancelOn: DependencyList) {
  const [drag, setDrag] = useState<ColumnDrag | null>(null);
  const cancel = useRef<(() => void) | null>(null);

  const start = (event: PointerEvent<HTMLElement>, options: ColumnDragOptions) => {
    const elements = getElements();
    const view = event.currentTarget.ownerDocument.defaultView;
    if (event.button !== 0 || event.pointerType === "touch") return;
    if (cancel.current !== null || elements === null || view === null) return;
    const { columnId, group, getCell, pinnedWidth, onDrop } = options;
    const { pointerId } = event;
    const { container } = elements;
    const from = group.indexOf(columnId);
    const origin: Point = { x: event.clientX, y: event.clientY };
    let point = origin;
    let dragging = false;
    let current: ColumnDrag = { columnId, targetId: null, side: "left" };

    const update = () => {
      let { x } = point;
      if (pinnedWidth !== null) {
        // Pinned columns cover the others, which cannot be a target there.
        const left = container.getBoundingClientRect().left + container.clientLeft;
        x = Math.max(x, left + pinnedWidth.left);
        x = Math.min(x, left + container.clientWidth - pinnedWidth.right);
      }
      // The gap the pointer is closest to: before the first column is 0.
      const gap = group.filter((id) => {
        const rect = getCell(id)?.getBoundingClientRect();
        return rect !== undefined && rect.left + rect.width / 2 < x;
      }).length;
      const side = gap > from ? "right" : "left";
      const target = side === "right" ? group[gap - 1] : group[gap];
      const targetId = target === undefined || target === columnId ? null : target;
      if (current.targetId === targetId && current.side === side) return;
      current = { columnId, targetId, side };
      setDrag(current);
    };
    const follow = (moved: globalThis.PointerEvent) => {
      point = { x: moved.clientX, y: moved.clientY };
      if (!dragging) {
        if (Math.hypot(point.x - origin.x, point.y - origin.y) < DRAG_THRESHOLD) return;
        dragging = true;
        // Not on press: captured pointers send their click to the container.
        container.setPointerCapture?.(pointerId);
        setDrag(current);
      }
      update();
    };
    const move = (moved: globalThis.PointerEvent) => {
      if (moved.pointerId !== pointerId) return;
      // The button can be released where the page does not hear about it.
      if ((moved.buttons & 1) === 0) finish();
      else follow(moved);
    };
    const listeners = new AbortController();
    const finish = (released = false) => {
      listeners.abort();
      stopScroll();
      cancel.current = null;
      if (!dragging) return;
      swallowClick(view, released);
      setDrag(null);
    };
    const release = (released: globalThis.PointerEvent) => {
      if (released.pointerId !== pointerId) return;
      follow(released);
      finish(true);
      if (dragging && current.targetId !== null) onDrop(current.targetId);
    };
    const abandon = (abandoned: globalThis.PointerEvent) => {
      if (abandoned.pointerId === pointerId) finish();
    };
    const keyDown = (pressed: KeyboardEvent) => {
      if (pressed.key !== "Escape" || !dragging) return;
      // The drag takes this Escape; the grid would also clear the selection.
      pressed.preventDefault();
      pressed.stopImmediatePropagation();
      finish();
    };

    const { signal } = listeners;
    view.addEventListener("pointermove", move, { signal });
    view.addEventListener("pointerup", release, { signal });
    view.addEventListener("pointercancel", abandon, { signal });
    view.addEventListener("blur", () => finish(), { signal });
    view.addEventListener("keydown", keyDown, { signal, capture: true });
    cancel.current = finish;
    const stopScroll = startEdgeScroll(
      elements,
      view,
      origin,
      () => (dragging && pinnedWidth !== null ? point : null),
      update,
      (from, to) => columnEdgeScroll(elements, pinnedWidth ?? { left: 0, right: 0 }, from, to),
    );
  };

  useEffect(() => () => cancel.current?.(), cancelOn);

  return { drag, start };
}
