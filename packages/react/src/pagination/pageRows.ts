import type { GridPaginationState } from "../components/types.js";

export interface PageBounds {
  /** The page that is shown: the last one when the wanted page does not exist (any more). */
  pageIndex: number;
  pageSize: number;
  /** At least 1: an empty grid has one empty page. */
  pageCount: number;
  /** Index of the first row of the page among all rows, and of the row after its last one. */
  start: number;
  end: number;
}

const whole = (value: number, least: number) =>
  Number.isFinite(value) ? Math.max(least, Math.floor(value)) : least;

export function pageBounds(page: GridPaginationState, rowCount: number): PageBounds {
  const pageSize = whole(page.pageSize, 1);
  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize));
  const pageIndex = Math.min(pageCount - 1, whole(page.pageIndex, 0));
  const start = pageIndex * pageSize;
  return { pageIndex, pageSize, pageCount, start, end: Math.min(rowCount, start + pageSize) };
}
