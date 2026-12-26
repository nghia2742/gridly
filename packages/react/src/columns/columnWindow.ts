import type { ColumnLayout, GridLayout } from "./layout.js";

/** Columns from which the grid virtualizes them when `columnVirtualization` is not set. */
export const COLUMN_VIRTUALIZATION_THRESHOLD = 30;

/** Columns rendered on each side of the visible ones. */
export const DEFAULT_COLUMN_OVERSCAN = 3;

/** Width assumed before the grid is measured (server render and first client render). */
export const INITIAL_VIEWPORT_WIDTH = 1200;

/** A mounted column, or the placeholder that stands in for columns that are not mounted. */
export type ColumnSlot =
  { kind: "column"; index: number } | { kind: "gap"; key: string; width: number };

/**
 * The cells of a row, from left to right. `mounted` holds the indexes of the
 * columns to render; pinned columns are always rendered. Every run of columns
 * left out becomes one gap as wide as they are together, so the columns that
 * are rendered keep their position. With no `mounted` every column is rendered.
 */
export function columnSlots(
  columns: readonly ColumnLayout[],
  mounted: ReadonlySet<number> | null,
): ColumnSlot[] {
  const slots: ColumnSlot[] = [];
  let skipped = 0;
  let gapStart = 0;
  const closeGap = () => {
    if (skipped > 0) slots.push({ kind: "gap", key: `gap-${gapStart}`, width: skipped });
    skipped = 0;
  };
  columns.forEach((column, index) => {
    if (mounted === null || column.pinned !== null || mounted.has(index)) {
      closeGap();
      slots.push({ kind: "column", index });
      return;
    }
    if (skipped === 0) gapStart = index;
    skipped += column.width;
  });
  closeGap();
  return slots;
}

/**
 * The `scrollLeft` that shows a scrolling column in full, between the pinned
 * ones, by the smallest move. Works from widths, so the column need not be
 * mounted. Returns the current value when it is already in view or pinned.
 */
export function scrollLeftForColumn(
  layout: GridLayout,
  columnId: string,
  view: { scrollLeft: number; clientWidth: number },
): number {
  let start = layout.leadingWidth;
  for (const column of layout.columns) {
    if (column.id !== columnId) {
      start += column.width;
      continue;
    }
    if (column.pinned !== null) return view.scrollLeft;
    const left = view.scrollLeft + layout.pinnedWidth.left;
    const right = view.scrollLeft + view.clientWidth - layout.pinnedWidth.right;
    if (start < left) return Math.max(0, view.scrollLeft - (left - start));
    const end = start + column.width;
    // A column wider than the view keeps its left edge visible.
    if (end > right) return view.scrollLeft + Math.min(end - right, start - left);
    return view.scrollLeft;
  }
  return view.scrollLeft;
}
