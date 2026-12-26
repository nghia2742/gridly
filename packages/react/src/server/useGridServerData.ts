"use client";

import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { GridColumnFiltersState, GridSortingState } from "../components/types.js";
import { useControllableState } from "../state/useControllableState.js";
import { ServerStore } from "./serverStore.js";
import {
  createServerBinding,
  type GridServerBinding,
  type GridServerRequest,
  type GridServerResult,
  type GridServerViewProps,
} from "./types.js";

export interface UseGridServerDataOptions<TData> {
  /**
   * Loads rows, sorted and filtered by the server. Called for the blocks in view only, and
   * never twice at the same time for one block. Reject to report a failure.
   */
  getRows: (request: GridServerRequest) => Promise<GridServerResult<TData>>;
  /** Required, and unique over all rows of the server: edits and selection follow it. */
  getRowId: (row: TData) => string;
  /** Rows per request. Default 100. Read on the first render only. */
  pageSize?: number;
  /**
   * Anything else the rows depend on, such as the text of a search box. Another value starts
   * from the top, as another sort does.
   */
  queryKey?: string;
  /** Controlled sort; when provided, the consumer's value is authoritative. */
  sorting?: GridSortingState;
  /** Initial sort when uncontrolled. Default none. */
  defaultSorting?: GridSortingState;
  onSortingChange?: (next: GridSortingState) => void;
  /** Controlled filters; when provided, the consumer's value is authoritative. */
  columnFilters?: GridColumnFiltersState;
  /** Initial filters when uncontrolled. Default none. */
  defaultColumnFilters?: GridColumnFiltersState;
  onColumnFiltersChange?: (next: GridColumnFiltersState) => void;
}

export interface GridServerGridProps<TData> extends GridServerViewProps {
  data: TData[];
  getRowId: (row: TData) => string;
  server: GridServerBinding;
}

export interface GridServerFormOptions<TData> {
  initialData: TData[];
  getRowId: (row: TData) => string;
  server: GridServerBinding;
}

export interface GridServerData<TData> {
  /** Spread on `Grid`, unless you run `useGridForm` yourself. */
  gridProps: GridServerGridProps<TData>;
  /** Spread into the options of `useGridForm`; its `gridProps` then hold everything `Grid` needs. */
  formOptions: GridServerFormOptions<TData>;
  /**
   * The rows loaded now, as the server sent them, in display order. Rows far from the view are
   * dropped once some thousands are loaded.
   */
  rows: TData[];
  /** Number of rows the filters leave; null until the first answer. */
  rowCount: number | null;
  /** Whether a request is running. */
  loading: boolean;
  /** What `getRows` rejected with, until a retry; undefined without a failure. */
  error: unknown;
  sorting: GridSortingState;
  columnFilters: GridColumnFiltersState;
  /** Asks again for the rows that failed to load. The grid has a button for it too. */
  retry: () => void;
  /**
   * Loads the rows in view again and forgets the others, for example after they changed on
   * the server. A form does it by itself after a submit. Edits are kept.
   */
  refresh: () => void;
}

const NO_SORTING: GridSortingState = [];
const NO_FILTERS: GridColumnFiltersState = [];

/** Rows that stay on a server, which also sorts and filters them. They load as the user scrolls. */
export function useGridServerData<TData extends object>({
  getRows,
  getRowId,
  pageSize = 100,
  queryKey = "",
  sorting: sortingProp,
  defaultSorting = NO_SORTING,
  onSortingChange,
  columnFilters: columnFiltersProp,
  defaultColumnFilters = NO_FILTERS,
  onColumnFiltersChange,
}: UseGridServerDataOptions<TData>): GridServerData<TData> {
  const [sorting, setSorting] = useControllableState({
    value: sortingProp,
    defaultValue: defaultSorting,
    onChange: onSortingChange,
  });
  const [columnFilters, setColumnFilters] = useControllableState({
    value: columnFiltersProp,
    defaultValue: defaultColumnFilters,
    onChange: onColumnFiltersChange,
  });
  // By content: a consumer may pass a new array with the same sort on every render.
  const key = JSON.stringify([sorting, columnFilters, queryKey]);
  const [store] = useState(
    () =>
      new ServerStore<TData>({ getRows, getRowId }, pageSize, key, {
        sorting,
        filters: columnFilters,
        searched: queryKey !== "",
      }),
  );
  store.options = { getRows, getRowId };
  // Before the browser paints, so the old rows are never seen under the new sort.
  useLayoutEffect(() => {
    store.setQuery(key, { sorting, filters: columnFilters, searched: queryKey !== "" });
  }, [store, key]);
  useEffect(() => {
    store.start();
    return () => store.stop();
  }, [store]);
  const view = useSyncExternalStore(store.subscribe, store.getView, store.getView);

  // One identity for the life of the grid, whatever the consumer passes.
  const [rowId] = useState(() => (row: TData) => store.options.getRowId(row));
  const { rows, loading } = view;
  const { refresh, retry } = store;
  const props = useMemo(() => {
    const viewProps: GridServerViewProps = {
      sorting,
      onSortingChange: setSorting,
      columnFilters,
      onColumnFiltersChange: setColumnFilters,
      manualSorting: true,
      manualFiltering: true,
      loading,
    };
    const { getView: current, setRange, setKeeper, setHeld } = store;
    const server = createServerBinding({
      view,
      current,
      setRange,
      setKeeper,
      setHeld,
      retry,
      refresh,
      viewProps,
    });
    return {
      gridProps: { ...viewProps, data: rows, getRowId: rowId, server },
      formOptions: { initialData: rows, getRowId: rowId, server },
    };
  }, [
    store,
    view,
    rows,
    loading,
    rowId,
    sorting,
    setSorting,
    columnFilters,
    setColumnFilters,
    retry,
    refresh,
  ]);

  return {
    ...props,
    rows,
    rowCount: view.rowCount,
    loading,
    error: view.failure?.error,
    sorting,
    columnFilters,
    retry,
    refresh,
  };
}
