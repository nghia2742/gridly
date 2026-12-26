import type { GridColumnFiltersState, GridSortingState } from "../components/types.js";

/** What `getRows` is asked for: the rows from `start` up to, not including, `end`. */
export interface GridServerRequest {
  /** Place of the first row, from 0, after sorting and filtering. */
  start: number;
  /** One past the last row. The first request can ask for more rows than there are. */
  end: number;
  /** Sort to apply, the most important column first. End with a unique column to keep pages apart. */
  sorting: GridSortingState;
  /** Filters to apply; a row has to pass all of them. */
  filters: GridColumnFiltersState;
  /** Aborted when the rows are not needed any more. Pass it to `fetch`. */
  signal: AbortSignal;
}

/** What `getRows` resolves to. */
export interface GridServerResult<TData> {
  /** The rows from `start` on, in order. */
  rows: TData[];
  /** Number of rows the filters leave, loaded or not. */
  rowCount: number;
  /**
   * Values for the totals row over every row the filters leave, by column ID, for columns with
   * a `summary`. Without one a column shows the total of the loaded rows and says so.
   */
  totals?: Record<string, unknown>;
}

/** The rows known so far. `positions`, `ids` and `rows` run in parallel, in display order. */
export interface ServerView<TData = unknown> {
  /** Another number for another sort or filter: positions mean something else then. */
  version: number;
  /** Null until the first rows of this sort and filter arrive. */
  rowCount: number | null;
  positions: readonly number[];
  ids: readonly string[];
  /** A new array only when other rows arrived. */
  rows: TData[];
  totals: Readonly<Record<string, unknown>> | undefined;
  /** Whether a filter or a search can leave rows out, so that a missing row may still exist. */
  filtered: boolean;
  loading: boolean;
  /** The first request that failed and was not tried again. */
  failure: { error: unknown } | null;
}

/** Props the server hook gives the grid, next to the rows themselves. */
export interface GridServerViewProps {
  sorting: GridSortingState;
  onSortingChange: (next: GridSortingState) => void;
  columnFilters: GridColumnFiltersState;
  onColumnFiltersChange: (next: GridColumnFiltersState) => void;
  manualSorting: true;
  manualFiltering: true;
  loading: boolean;
}

/** Rows that have to stay loaded however far away they are, because something points at them. */
export interface KeptRows {
  has: (rowId: string) => boolean;
  /** First and last row of what is selected, in any order; the rows between them stay, too. */
  ranges: readonly (readonly [string, string])[];
}

export interface ServerBindingState {
  view: ServerView;
  /** The rows right now, also those not rendered yet. */
  current: () => ServerView;
  /** The grid reports which rows are in view; `end` is not included. */
  setRange: (start: number, end: number) => void;
  /** Asked before rows far from the view are dropped. */
  setKeeper: (keeper: (() => KeptRows) | null) => void;
  /**
   * Where a row of the draft stood when it was last loaded under this sort and filter. A form
   * adds it; undefined when that is not known.
   */
  placeOf?: (rowId: string) => number | undefined;
  /** While held, a refresh waits: replacing the rows would take an open editor away. */
  setHeld: (held: boolean) => void;
  retry: () => void;
  refresh: () => void;
  viewProps: GridServerViewProps;
}

const internals: unique symbol = Symbol("gridly.server");

/**
 * Connects a `Grid` or `useGridForm` to `useGridServerData`, which creates it. Its contents
 * are not public API.
 */
export interface GridServerBinding {
  readonly [internals]: ServerBindingState;
}

export function createServerBinding(state: ServerBindingState): GridServerBinding {
  return { [internals]: state };
}

export function readServerBinding(
  binding: GridServerBinding | undefined,
): ServerBindingState | undefined {
  return binding?.[internals];
}
