import {
  createSortedRowModel,
  type RowData,
  type RowModel,
  type Table,
  type TableFeatures,
} from "@tanstack/react-table";
import { useRef, useState } from "react";
import type { GridColumnFiltersState, GridSortingState } from "../components/types.js";

interface HeldState {
  ids: readonly string[];
  /** The sort and filters the rows were added under. */
  sorting: GridSortingState;
  filters: GridColumnFiltersState;
}

const NONE: readonly string[] = [];

/** Table `meta` read by `createHeldRowModel`. */
export interface HeldRowsMeta {
  heldRowIds: readonly string[];
  /** The consumer sorts: rows keep the order of the data. */
  manualSorting?: boolean;
  /** Exactly these rows, in this order: those of a server, which sorts and filters them. */
  rowOrder?: readonly string[] | undefined;
}

/** Equal content: a consumer may pass a new array with the same sort on every render. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  const plain = (value: object) =>
    Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype;
  if (!plain(a) || !plain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && sameValue(a[key as never], b[key as never]))
  );
}

/**
 * Rows added while the grid is sorted or filtered. They stand at the end until
 * the sort or the filters change; otherwise a new, still empty row would jump
 * away or vanish the moment it is added.
 */
export function useHeldRows(sorting: GridSortingState, filters: GridColumnFiltersState) {
  const [held, setHeld] = useState<HeldState>({ ids: NONE, sorting, filters });
  const latest = useRef({ sorting, filters });
  latest.current = { sorting, filters };
  const isCurrent = (state: HeldState, now: { sorting: unknown; filters: unknown }) =>
    sameValue(state.sorting, now.sorting) && sameValue(state.filters, now.filters);

  const current = held.ids.length === 0 || isCurrent(held, { sorting, filters });
  // Let go for good, so that going back to the first sort does not hold them again.
  if (!current) setHeld({ ids: NONE, sorting, filters });

  return {
    ids: current ? held.ids : NONE,
    hold: (rowIds: readonly string[]) =>
      setHeld((state) => ({
        ...latest.current,
        ids: [...new Set([...(isCurrent(state, latest.current) ? state.ids : NONE), ...rowIds])],
      })),
    rename: (ids: ReadonlyMap<string, string>) =>
      setHeld((state) => ({ ...state, ids: state.ids.map((id) => ids.get(id) ?? id) })),
  };
}

/**
 * The sorted rows, with the held rows (`meta.heldRowIds`) moved to the end,
 * also those a filter would hide. It is the last step of the table's own row
 * model, so selection, clipboard and keyboard all see the same order.
 */
export function createHeldRowModel<TFeatures extends TableFeatures, TData extends RowData>(): (
  table: Table<TFeatures, TData>,
) => () => RowModel<TFeatures, TData> {
  const createSorted = createSortedRowModel<TFeatures, TData>();
  return (table) => {
    const getSorted = createSorted(table);
    type Model = RowModel<TFeatures, TData>;
    let last: { sorted: Model; core: Model; ids: readonly string[]; model: Model } | null = null;
    return () => {
      const meta = (table.options as { meta?: HeldRowsMeta }).meta;
      const models = table as unknown as Record<
        "getCoreRowModel" | "getPreSortedRowModel",
        () => Model
      >;
      const core = models.getCoreRowModel();
      const order = meta?.rowOrder;
      if (order !== undefined) {
        if (last?.core === core && last.ids === order) return last.model;
        const rows = order.flatMap((id) => core.rowsById[id] ?? []);
        const model: Model = { ...core, rows, flatRows: rows };
        last = { sorted: core, core, ids: order, model };
        return model;
      }
      const sorted = meta?.manualSorting === true ? models.getPreSortedRowModel() : getSorted();
      const ids = meta?.heldRowIds ?? NONE;
      // Without a sort or filter the model is the data itself: rows stand where they were added.
      if (ids.length === 0 || sorted === core) return sorted;
      if (last?.sorted === sorted && last.core === core && last.ids === ids) return last.model;
      const held = ids.flatMap((id) => core.rowsById[id] ?? []);
      const heldIds = new Set(held.map((row) => row.id));
      const rows = [...sorted.rows.filter((row) => !heldIds.has(row.id)), ...held];
      const model: Model = { ...sorted, rows, flatRows: rows };
      last = { sorted, core, ids, model };
      return model;
    };
  };
}
