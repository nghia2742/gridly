import type { RowData, RowModel, Table, TableFeatures } from "@tanstack/react-table";
import type { GridPaginationState } from "../components/types.js";

/** Table `meta` read by `createPageRowModel`. */
export interface PageMeta {
  /** The page to show; null shows every row. */
  page: GridPaginationState | null;
}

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

/**
 * The rows of one page. It is the last step of the table's row model, so keyboard, selection and
 * cut only see the page, while `getPrePaginatedRowModel` still has every row the filters leave.
 */
export function createPageRowModel<TFeatures extends TableFeatures, TData extends RowData>(): (
  table: Table<TFeatures, TData>,
) => () => RowModel<TFeatures, TData> {
  return (table) => {
    type Model = RowModel<TFeatures, TData>;
    let last: { all: Model; start: number; end: number; model: Model } | null = null;
    return () => {
      const page = (table.options as { meta?: PageMeta }).meta?.page ?? null;
      const all = table.getPrePaginatedRowModel();
      if (page === null) return all;
      const { start, end } = pageBounds(page, all.rows.length);
      if (last?.all === all && last.start === start && last.end === end) return last.model;
      const rows = all.rows.slice(start, end);
      const model: Model = { ...all, rows, flatRows: rows };
      last = { all, start, end, model };
      return model;
    };
  };
}
