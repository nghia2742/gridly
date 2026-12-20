import { useEffect, useRef, type PointerEvent } from "react";

export interface ResizeOptions {
  /** Rendered width, which can be larger than the column's own size. */
  width: number;
  /** -1 when the handle sits on the left edge of the column. */
  direction: 1 | -1;
  onResize: (width: number) => void;
  onCancel: () => void;
  /** Called once when the drag is over, however it ended. */
  onEnd: () => void;
}

/**
 * Pointer drag of a column's resize handle. The width follows the pointer;
 * Escape or a cancelled pointer restores the size from before the drag.
 */
export function useColumnResize() {
  const cancel = useRef<(() => void) | null>(null);

  /** Returns whether a drag started. */
  const start = (event: PointerEvent<HTMLElement>, options: ResizeOptions): boolean => {
    const view = event.currentTarget.ownerDocument.defaultView;
    if (event.button !== 0 || cancel.current !== null || view === null) return false;
    const { pointerId, clientX: origin } = event;
    // Keeps the resize cursor while the pointer is off the handle.
    event.currentTarget.setPointerCapture?.(pointerId);
    const listeners = new AbortController();
    const finish = () => {
      listeners.abort();
      cancel.current = null;
      options.onEnd();
    };
    const undo = () => {
      finish();
      options.onCancel();
    };
    let moved = false;
    const move = (event: globalThis.PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const travel = (event.clientX - origin) * options.direction;
      moved ||= travel !== 0;
      if (moved) options.onResize(options.width + travel);
    };
    const release = (event: globalThis.PointerEvent) => {
      if (event.pointerId === pointerId) finish();
    };
    const abandon = (event: globalThis.PointerEvent) => {
      if (event.pointerId === pointerId) undo();
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // The drag takes this Escape; the grid would also clear the selection.
      event.preventDefault();
      event.stopImmediatePropagation();
      undo();
    };

    const { signal } = listeners;
    view.addEventListener("pointermove", move, { signal });
    view.addEventListener("pointerup", release, { signal });
    view.addEventListener("pointercancel", abandon, { signal });
    view.addEventListener("blur", finish, { signal });
    view.addEventListener("keydown", keyDown, { signal, capture: true });
    cancel.current = finish;
    return true;
  };

  useEffect(() => () => cancel.current?.(), []);

  return start;
}
