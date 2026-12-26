import { useEffect, useRef, useState, type DependencyList, type PointerEvent } from "react";
import { fillTarget, type RangeBounds } from "@niano/gridly-core";
import { cellAtPoint, startEdgeScroll, type GridElements, type Point } from "../drag/pointer.js";

/** Pointer travel before a press on the handle counts as a drag, in pixels. */
const DRAG_THRESHOLD = 3;

function sameBounds(a: RangeBounds | null, b: RangeBounds | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    a.minRowIndex === b.minRowIndex &&
    a.maxRowIndex === b.maxRowIndex &&
    a.minColumnIndex === b.minColumnIndex &&
    a.maxColumnIndex === b.maxColumnIndex
  );
}

/**
 * Pointer drag of the fill handle. Nothing is written until the pointer is
 * released; Escape, a cancelled pointer, the window losing focus, and any
 * change of `cancelOn` end the drag without calling `onFill`.
 *
 * Events are captured by the scroll container and not by the handle, because
 * virtualization unmounts the handle once its row scrolls away.
 */
export function useFillDrag(getElements: () => GridElements | null, cancelOn: DependencyList) {
  const [target, setTarget] = useState<RangeBounds | null>(null);
  const cancel = useRef<(() => void) | null>(null);

  const start = (
    event: PointerEvent<HTMLElement>,
    source: RangeBounds,
    /** `switched`: Ctrl or Cmd was held on release, which swaps copy and series. */
    onFill: (target: RangeBounds, switched: boolean) => void,
  ) => {
    const elements = getElements();
    const view = event.currentTarget.ownerDocument.defaultView;
    if (event.button !== 0 || cancel.current !== null || elements === null || view === null) return;
    const { pointerId } = event;
    const { container } = elements;
    const origin: Point = { x: event.clientX, y: event.clientY };
    let point = origin;
    let dragging = false;
    let current: RangeBounds | null = null;

    const update = () => {
      const cell = cellAtPoint(elements, point);
      const next = cell === null ? null : fillTarget(source, cell);
      if (sameBounds(next, current)) return;
      current = next;
      setTarget(next);
    };
    const move = (moved: globalThis.PointerEvent) => {
      if (moved.pointerId !== pointerId) return;
      point = { x: moved.clientX, y: moved.clientY };
      dragging ||= Math.hypot(point.x - origin.x, point.y - origin.y) >= DRAG_THRESHOLD;
      if (dragging) update();
    };
    const listeners = new AbortController();
    const finish = () => {
      listeners.abort();
      stopScroll();
      cancel.current = null;
      setTarget(null);
    };
    const release = (released: globalThis.PointerEvent) => {
      if (released.pointerId !== pointerId) return;
      move(released);
      finish();
      if (current !== null) onFill(current, released.ctrlKey || released.metaKey);
    };
    const abandon = (abandoned: globalThis.PointerEvent) => {
      if (abandoned.pointerId === pointerId) finish();
    };
    const keyDown = (pressed: KeyboardEvent) => {
      if (pressed.key !== "Escape") return;
      // The drag takes this Escape; the grid would also clear the selection.
      pressed.preventDefault();
      pressed.stopImmediatePropagation();
      finish();
    };

    const { signal } = listeners;
    view.addEventListener("pointermove", move, { signal });
    view.addEventListener("pointerup", release, { signal });
    view.addEventListener("pointercancel", abandon, { signal });
    view.addEventListener("blur", finish, { signal });
    view.addEventListener("keydown", keyDown, { signal, capture: true });
    container.setPointerCapture?.(pointerId);
    cancel.current = finish;
    // Updates on every frame: rows scrolled into place are mounted a moment
    // later, and the wheel can move cells under a pointer that stands still.
    const stopScroll = startEdgeScroll(
      elements,
      view,
      origin,
      () => (dragging ? point : null),
      update,
    );
  };

  useEffect(() => () => cancel.current?.(), cancelOn);

  return { target, start };
}
