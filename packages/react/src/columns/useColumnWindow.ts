import { useMemo, useReducer, useRef, type RefObject } from "react";
import { useElementEffect } from "../virtual/useElementEffect.js";
import { createOffsets, mountedIndexes, visibleRange } from "../virtual/offsets.js";
import { observeViewport } from "../virtual/viewport.js";
import { columnSlots, INITIAL_VIEWPORT_WIDTH, type ColumnSlot } from "./columnWindow.js";
import type { GridLayout } from "./layout.js";

export interface ColumnWindow {
  /** Whether the grid mounts only some of its columns. */
  enabled: boolean;
  /** What to render in the header and in every row, in order. */
  slots: ColumnSlot[];
}

/**
 * Horizontal virtualization of the scrolling columns. Pinned columns are always mounted, and so
 * are `keepColumnIds`: the columns that hold the tab stop, an open editor or menu, or a drag in
 * progress. Widths come from the layout, so nothing is measured in the DOM.
 */
export function useColumnWindow({
  enabled,
  scrollRef,
  layout,
  overscan,
  keepColumnIds,
}: {
  enabled: boolean;
  scrollRef: RefObject<HTMLElement | null>;
  layout: GridLayout;
  overscan: number;
  keepColumnIds: readonly (string | null | undefined)[];
}): ColumnWindow {
  const columns = layout.columns;
  // Keys cost a pass over the columns, which a grid without a window need not pay on every render.
  const widthsKey = enabled
    ? columns.map((column) => `${column.id}:${column.width}`).join("|")
    : "";
  const pinnedKey = enabled
    ? columns.map((column) => (column.pinned === null ? "" : "p")).join("")
    : "";
  const offsets = useMemo(() => {
    const made = createOffsets(enabled ? columns.length : 0, 0);
    for (let index = 0; index < made.count; index += 1) made.setSize(index, columns[index]!.width);
    return made;
  }, [widthsKey, enabled]);
  const pinned = useMemo(
    () => columns.flatMap((column, index) => (column.pinned === null ? [] : [index])),
    [widthsKey, pinnedKey],
  );

  const [, render] = useReducer((version: number) => version + 1, 0);
  // The first render (server and hydration) assumes a typical screen.
  const view = useRef({ left: 0, width: INITIAL_VIEWPORT_WIDTH });
  const rangeNow = () =>
    visibleRange(offsets, view.current.left - layout.leadingWidth, view.current.width);
  const range = rangeNow();
  const rangeKey = range === null ? "" : `${range.startIndex}:${range.endIndex}`;
  const latest = useRef({ rangeNow, rangeKey });
  latest.current = { rangeNow, rangeKey };

  const attach = (element: HTMLElement) => {
    const changed = () => {
      const next = latest.current.rangeNow();
      return (
        (next === null ? "" : `${next.startIndex}:${next.endIndex}`) !== latest.current.rangeKey
      );
    };
    view.current.left = element.scrollLeft;
    return observeViewport(
      element,
      () => {
        view.current.left = element.scrollLeft;
        if (changed()) render();
      },
      () => {
        view.current.width = element.clientWidth;
        if (changed()) render();
      },
    );
  };
  useElementEffect(() => (enabled ? scrollRef.current : null), attach);

  let items: number[] = [];
  if (range !== null) {
    const keep = keepColumnIds.map((id) => columns.findIndex((column) => column.id === id));
    items = mountedIndexes(range, overscan, columns.length, [...pinned, ...keep]);
  }
  // No layout (the grid has no width yet): mount everything rather than nothing.
  const active = items.length > 0;
  const slots = useMemo(
    () => columnSlots(columns, active ? new Set(items) : null),
    [widthsKey, pinnedKey, active, items.join(",")],
  );
  return { enabled, slots };
}
