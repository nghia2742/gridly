import type { CSSProperties } from "react";
import type { GridColumnPinningState, GridColumnSizingState } from "../components/types.js";

/** Column width without `width` or a size set by the user, in pixels. */
export const DEFAULT_COLUMN_WIDTH = 160;

/** Smallest width without `minWidth`, in pixels: room for the header controls. */
export const DEFAULT_MIN_COLUMN_WIDTH = 60;

export interface ColumnSize {
  width?: number | undefined;
  minWidth?: number | undefined;
  maxWidth?: number | undefined;
}

export type PinSide = "left" | "right";

export interface ColumnLayout {
  id: string;
  width: number;
  /** Takes the space left over when all columns together are narrower than the grid. */
  stretch: boolean;
  pinned: PinSide | null;
  /** Distance to the edge the column is pinned to. */
  offset: number;
  /** The pinned column next to the scrolling ones. */
  pinEdge: boolean;
}

export interface GridLayout {
  columns: ColumnLayout[];
  /** Width of all columns together with `leadingWidth`. */
  totalWidth: number;
  /** Width of the checkbox column before the first column; 0 without one. */
  leadingWidth: number;
  /** Widths covered by pinned columns on each side; the left one includes `leadingWidth`. */
  pinnedWidth: { left: number; right: number };
}

export function clampWidth(width: number, column: ColumnSize | undefined): number {
  const min = column?.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH;
  return Math.round(Math.max(min, Math.min(width, column?.maxWidth ?? Infinity)));
}

/** Widths and pinned positions of the columns, given in display order. */
export function columnLayout(
  columnIds: readonly string[],
  columns: readonly (ColumnSize & { id: string })[],
  sizing: GridColumnSizingState,
  pinning: GridColumnPinningState,
  leadingWidth = 0,
): GridLayout {
  const layouts = columnIds.map((id): ColumnLayout => {
    const column = columns.find((entry) => entry.id === id);
    return {
      id,
      width: clampWidth(sizing[id] ?? column?.width ?? DEFAULT_COLUMN_WIDTH, column),
      stretch: false,
      pinned: pinning.left.includes(id) ? "left" : pinning.right.includes(id) ? "right" : null,
      offset: 0,
      pinEdge: false,
    };
  });
  const left = layouts.filter((column) => column.pinned === "left");
  const right = layouts.filter((column) => column.pinned === "right");
  const pinnedWidth = { left: leadingWidth, right: 0 };
  for (const column of left) {
    column.offset = pinnedWidth.left;
    pinnedWidth.left += column.width;
  }
  for (const column of [...right].reverse()) {
    column.offset = pinnedWidth.right;
    pinnedWidth.right += column.width;
  }
  const leftEdge = left.at(-1);
  const rightEdge = right[0];
  if (leftEdge) leftEdge.pinEdge = true;
  if (rightEdge) rightEdge.pinEdge = true;
  // No pinned offset depends on the width of this column, so it can stretch.
  const stretch = layouts.filter((column) => column.pinned !== "right").at(-1) ?? rightEdge;
  if (stretch) stretch.stretch = true;
  return {
    columns: layouts,
    totalWidth: layouts.reduce((sum, column) => sum + column.width, leadingWidth),
    leadingWidth,
    pinnedWidth,
  };
}

/**
 * Inline, like the sizes, so pinning also works without the stylesheet. Above the
 * error message of a cell that is not pinned (1).
 */
export function pinStyle(column: ColumnLayout | undefined): CSSProperties {
  if (!column?.pinned) return {};
  return { position: "sticky", [column.pinned]: column.offset, zIndex: 2 };
}

/** Moves a column to the place of another one; the columns in between shift over. */
export function moveColumn(
  columnIds: readonly string[],
  columnId: string,
  targetId: string,
): string[] {
  const target = columnIds.indexOf(targetId);
  if (target === -1 || !columnIds.includes(columnId)) return [...columnIds];
  const next = columnIds.filter((id) => id !== columnId);
  next.splice(target, 0, columnId);
  return next;
}

/** The whole column order: columns missing from `order` follow in their own order. */
export function fullColumnOrder(
  order: readonly string[],
  columns: readonly { id: string }[],
): string[] {
  return [...new Set([...order, ...columns.map((column) => column.id)])];
}

/** Moves a column to the inner end of a pinned side, or back between the pinned ones. */
export function pinColumn(
  pinning: GridColumnPinningState,
  columnId: string,
  side: PinSide | null,
): GridColumnPinningState {
  const left = pinning.left.filter((id) => id !== columnId);
  const right = pinning.right.filter((id) => id !== columnId);
  if (side === "left") left.push(columnId);
  if (side === "right") right.unshift(columnId);
  return { left, right };
}
