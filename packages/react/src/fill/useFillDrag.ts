import { useEffect, useRef, useState, type DependencyList, type PointerEvent } from "react";
import { fillTarget, type RangeBounds } from "@gridly/core";
import { cellAtPoint, edgeScroll, type GridElements, type Point } from "./pointer.js";

/** Pointer travel before a press on the handle counts as a drag, in pixels. */
const DRAG_THRESHOLD = 3;

/** Duration of the frame that scroll steps are defined for, in milliseconds. */
const FRAME = 1000 / 60;

/** Longest time between two frames that still counts towards scrolling. */
const MAX_PAUSE = 50;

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
    onFill: (target: RangeBounds) => void,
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
    let frame = 0;
    let lastTick = view.performance.now();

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
    // Runs every frame: rows scrolled into place are mounted a moment later,
    // and the wheel can move cells under a pointer that stands still.
    const tick = (now: number) => {
      frame = view.requestAnimationFrame(tick);
      // Same speed on every display; a long pause must not cause a jump.
      const frames = Math.min(now - lastTick, MAX_PAUSE) / FRAME;
      lastTick = now;
      if (!dragging) return;
      const scroll = edgeScroll(elements, point);
      if (scroll.y !== 0) container.scrollTop += scroll.y * frames;
      if (scroll.x !== 0) container.scrollLeft += scroll.x * frames;
      update();
    };
    const listeners = new AbortController();
    const finish = () => {
      listeners.abort();
      view.cancelAnimationFrame(frame);
      cancel.current = null;
      setTarget(null);
    };
    const release = (released: globalThis.PointerEvent) => {
      if (released.pointerId !== pointerId) return;
      move(released);
      finish();
      if (current !== null) onFill(current);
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
    frame = view.requestAnimationFrame(tick);
  };

  useEffect(() => () => cancel.current?.(), cancelOn);

  return { target, start };
}
