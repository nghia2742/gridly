import { defaultRangeExtractor, useVirtualizer, type Range } from "@tanstack/react-virtual";
import { useCallback, useLayoutEffect, useMemo, type RefObject } from "react";
import { columnSlots, INITIAL_VIEWPORT_WIDTH, type ColumnSlot } from "./columnWindow.js";
import { DEFAULT_COLUMN_WIDTH, type GridLayout } from "./layout.js";

export interface ColumnWindow {
  /** Whether the grid mounts only some of its columns. */
  enabled: boolean;
  /** What to render in the header and in every row, in order. */
  slots: ColumnSlot[];
}

/**
 * Horizontal virtualization of the scrolling columns with TanStack Virtual.
 * Pinned columns are always mounted, and so are `keepColumnIds`: the columns
 * that hold the tab stop, an open editor or menu, or a drag in progress.
 * Widths come from the layout, so nothing is measured in the DOM.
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
  const keepIndexes = useMemo(
    () =>
      [
        ...new Set(
          [...keepColumnIds.map((id) => columns.findIndex((column) => column.id === id))].filter(
            (index) => index !== -1,
          ),
        ),
      ].sort((a, b) => a - b),
    [widthsKey, keepColumnIds.join("|")],
  );
  const pinnedKey = enabled
    ? columns.map((column) => (column.pinned === null ? "" : "p")).join("")
    : "";
  const rangeExtractor = useCallback(
    (range: Range) => {
      const always = columns.flatMap((column, index) => (column.pinned === null ? [] : [index]));
      return [...new Set([...defaultRangeExtractor(range), ...always, ...keepIndexes])].sort(
        (a, b) => a - b,
      );
    },
    [pinnedKey, keepIndexes],
  );
  const virtualizer = useVirtualizer<HTMLElement, Element>({
    horizontal: true,
    count: enabled ? columns.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) => columns[index]?.width ?? DEFAULT_COLUMN_WIDTH,
    getItemKey: (index) => columns[index]?.id ?? index,
    overscan,
    paddingStart: layout.leadingWidth,
    rangeExtractor,
    // The first render (server and hydration) assumes a typical screen.
    initialRect: { width: INITIAL_VIEWPORT_WIDTH, height: 0 },
  });
  // Widths are estimates the virtualizer keeps until told they changed.
  useLayoutEffect(() => {
    if (enabled) virtualizer.measure();
  }, [widthsKey, enabled, virtualizer]);

  const items = virtualizer.getVirtualItems();
  // No layout (the grid has no width yet): mount everything rather than nothing.
  const active = enabled && items.length > 0;
  const slots = useMemo(
    () => columnSlots(columns, active ? new Set(items.map((item) => item.index)) : null),
    [widthsKey, pinnedKey, active, items.map((item) => item.index).join(",")],
  );
  return { enabled, slots };
}
