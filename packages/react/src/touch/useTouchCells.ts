import { useEffect, useRef, type DependencyList, type PointerEvent } from "react";
import type { CellPosition } from "@niano/gridly-core";
import { cellAtPoint, startEdgeScroll, type GridElements, type Point } from "../drag/pointer.js";
import { useElementEffect } from "../virtual/useElementEffect.js";

/** Press time before a still finger starts a range selection, in milliseconds. */
export const LONG_PRESS_MS = 450;

/** Finger travel that turns a press into a scroll, in pixels. */
export const TOUCH_SLOP = 10;

/** Longest time between two taps on a cell that open its editor, in milliseconds. */
export const DOUBLE_TAP_MS = 400;

/** How long after a finger lifts a tap's click may still arrive, in milliseconds. */
const CLICK_WINDOW_MS = 700;

interface Tap<A> {
  address: A;
  /** The cell was already the active cell when the finger went down. */
  wasActive: boolean;
  at: number;
}

export interface TouchCellOptions<A> {
  /** Selects the cell alone and makes it active: the anchor of a long-press selection. */
  onSelect: (address: A) => void;
  /** Moves the free corner of the range being dragged. */
  onExtend: (cell: CellPosition) => void;
  sameCell: (a: A, b: A | null) => boolean;
  activeCell: A | null;
}

/**
 * Touch gestures on data cells, on top of the click events the browser sends
 * after a tap:
 *
 * - a tap that lands on the active cell, or a second tap on a cell shortly after
 *   the first, asks for the editor (`takeEditRequest`, called from the click);
 * - a finger that stays still for `LONG_PRESS_MS` starts a range selection and
 *   then drags its far corner, scrolling the grid at the edges;
 * - a finger that moves before that scrolls the grid natively.
 *
 * Mouse and pen pointers are ignored; they keep the mouse handlers.
 *
 * Range selection needs the browser not to pan under the finger. `touch-action`
 * cannot change in the middle of a gesture, so a non-passive `touchmove` listener
 * on the scroll container, registered for good, cancels the pan while selecting.
 */
export function useTouchCells<A>(
  getElements: () => GridElements | null,
  cancelOn: DependencyList,
  options: TouchCellOptions<A>,
) {
  const latest = useRef(options);
  latest.current = options;
  const selecting = useRef(false);
  const cancel = useRef<(() => void) | null>(null);
  /** Whether the last press on a cell was by finger: its context menu stays the browser's. */
  const byTouch = useRef(false);
  const lastTap = useRef<Tap<A> | null>(null);
  /** When the last tap asked for the editor; null when none is waiting for its click. */
  const request = useRef<number | null>(null);

  const start = (event: PointerEvent<HTMLElement>, address: A) => {
    byTouch.current = event.pointerType === "touch";
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    const elements = getElements();
    const view = event.currentTarget.ownerDocument.defaultView;
    cancel.current?.();
    request.current = null;
    if (elements === null || view === null) return;
    const { pointerId } = event;
    const origin: Point = { x: event.clientX, y: event.clientY };
    let point = origin;
    let moved = false;
    let stopScroll: (() => void) | null = null;
    const wasActive = latest.current.sameCell(address, latest.current.activeCell);
    const previous = lastTap.current;
    const startedAt = event.timeStamp;

    const listeners = new AbortController();
    const { signal } = listeners;
    const finish = () => {
      listeners.abort();
      clearTimeout(timer);
      stopScroll?.();
      selecting.current = false;
      cancel.current = null;
    };
    const timer = setTimeout(() => {
      if (moved) return;
      selecting.current = true;
      latest.current.onSelect(address);
      stopScroll = startEdgeScroll(
        elements,
        view,
        origin,
        () => point,
        (atEdge) => {
          const cell = atEdge ? cellAtPoint(elements, point) : null;
          if (cell !== null) latest.current.onExtend(cell);
        },
      );
    }, LONG_PRESS_MS);

    view.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerId !== pointerId) return;
        point = { x: event.clientX, y: event.clientY };
        if (selecting.current) {
          const cell = cellAtPoint(elements, point);
          if (cell !== null) latest.current.onExtend(cell);
        } else if (Math.hypot(point.x - origin.x, point.y - origin.y) > TOUCH_SLOP) {
          moved = true;
          clearTimeout(timer);
        }
      },
      { signal },
    );
    view.addEventListener(
      "pointerup",
      (event) => {
        if (event.pointerId !== pointerId) return;
        const wasSelecting = selecting.current;
        finish();
        if (wasSelecting || moved) {
          lastTap.current = null;
          return;
        }
        const isDouble =
          previous !== null &&
          latest.current.sameCell(address, previous.address) &&
          startedAt - previous.at <= DOUBLE_TAP_MS;
        lastTap.current = { address, wasActive, at: event.timeStamp };
        if (wasActive || isDouble) request.current = event.timeStamp;
        // A tap on an already active cell or a second tap is the one that edits;
        // a third tap starts over.
        if (isDouble) lastTap.current = null;
      },
      { signal },
    );
    view.addEventListener("pointercancel", finish, { signal });
    view.addEventListener("blur", finish, { signal });
    cancel.current = finish;
  };

  /**
   * Called from the cell's click: true once for a tap that should open the
   * editor. The browser's click follows the finger lifting by a few milliseconds.
   */
  const takeEditRequest = (now: number): boolean => {
    const asked = request.current;
    request.current = null;
    return asked !== null && now - asked <= CLICK_WINDOW_MS;
  };

  /** True while a long press is selecting, so the context menu stays closed. */
  const isSelecting = () => selecting.current;

  const lastWasTouch = () => byTouch.current;

  useEffect(() => () => cancel.current?.(), cancelOn);

  // Must exist before the finger lands: the browser decides at touchstart whether
  // the gesture's touchmove events can be cancelled. Only the first move of a pan
  // waits for it; the browser sends later ones without waiting.
  const holdPan = (container: HTMLElement) => {
    const stopPan = (move: TouchEvent) => {
      if (selecting.current && move.cancelable) move.preventDefault();
    };
    container.addEventListener("touchmove", stopPan, { passive: false });
    return () => container.removeEventListener("touchmove", stopPan);
  };
  useElementEffect(() => getElements()?.container ?? null, holdPan);

  return { start, takeEditRequest, isSelecting, lastWasTouch };
}
