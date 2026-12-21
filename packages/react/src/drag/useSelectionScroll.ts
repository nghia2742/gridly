import { useEffect, useRef, type DependencyList, type MouseEvent } from "react";
import type { CellPosition } from "@niano/gridly-core";
import { cellAtPoint, startEdgeScroll, type GridElements, type Point } from "./pointer.js";

/**
 * Keeps a selection drag going past the visible cells (#62).
 *
 * TanStack extends the range when the mouse enters a cell, which cannot happen
 * outside the grid. While the pointer is near or beyond an edge this scrolls
 * the grid and calls `onExtend` with the closest visible cell instead.
 */
export function useSelectionScroll(
  getElements: () => GridElements | null,
  cancelOn: DependencyList,
) {
  const cancel = useRef<(() => void) | null>(null);

  const start = (event: MouseEvent<HTMLElement>, onExtend: (cell: CellPosition) => void) => {
    const elements = getElements();
    const view = event.currentTarget.ownerDocument.defaultView;
    cancel.current?.();
    if (event.button !== 0 || elements === null || view === null) return;
    let point: Point | null = null;

    const listeners = new AbortController();
    const stopScroll = startEdgeScroll(
      elements,
      view,
      { x: event.clientX, y: event.clientY },
      () => point,
      (atEdge) => {
        const cell = atEdge && point !== null ? cellAtPoint(elements, point) : null;
        if (cell !== null) onExtend(cell);
      },
    );
    const finish = () => {
      listeners.abort();
      stopScroll();
      cancel.current = null;
    };
    const { signal } = listeners;
    view.addEventListener(
      "mousemove",
      (moved) => {
        // The button can be released where the page does not hear about it.
        if ((moved.buttons & 1) === 0) finish();
        else point = { x: moved.clientX, y: moved.clientY };
      },
      { signal },
    );
    view.addEventListener("mouseup", finish, { signal });
    view.addEventListener("blur", finish, { signal });
    cancel.current = finish;
  };

  useEffect(() => () => cancel.current?.(), cancelOn);

  return start;
}
