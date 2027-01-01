import { isValidRowId, resolveRowId } from "@niano/gridly-core";
import type {
  GridColumnFiltersState,
  GridColumnMeta,
  GridPaginationState,
  GridSortingState,
} from "../components/types.js";
import { changedBetween, type ReadId, type RowIndex } from "../data/rowIndex.js";
import { pageBounds, type PageBounds } from "../pagination/pageRows.js";
import { filterTest, valueFilterOf, type ValueFilter } from "./filter.js";
import { holdsRow, moveRows } from "./merge.js";
import {
  finish,
  hasRanks,
  hold,
  rowComparator,
  sortColumns,
  sortRows,
  type SortColumn,
  type Sorted,
} from "./sort.js";
import { sameValue, valueReader } from "./values.js";
import { rowView, type RowView } from "./view.js";

export interface RowModelInput<TData> {
  /** IDs of `data`, which it holds. */
  index: RowIndex<TData>;
  columns: readonly GridColumnMeta[];
  sorting: GridSortingState;
  columnFilters: GridColumnFiltersState;
  /** The consumer sorts: rows keep the order of the data. */
  manualSorting: boolean;
  manualFiltering: boolean;
  /** Exactly these rows, in this order: those of a server, which sorts and filters them. */
  rowOrder: readonly string[] | undefined;
  /** Rows that stand at the end, also those a filter would hide. */
  heldIds: readonly string[];
  page: GridPaginationState | null;
  /** A large sort may be left to `pending`, which the caller then runs in slices. */
  slice?: boolean;
}

export interface Rows<TData> {
  /** Every row the sorts and filters leave, on all pages. */
  all: RowView<TData>;
  /** The rows of the page; `all` without pages. */
  shown: RowView<TData>;
  bounds: PageBounds | null;
  /** The first rows the filters leave, in the order of the data. */
  sample: () => TData[];
  /** A sort still to be done; until then the rows stand as they did. */
  pending: Pending | null;
}

export interface Pending {
  /** Sorts for about `ms`; true once the next call of the model gives the new order. */
  step: (ms: number) => boolean;
}

/** From this many rows on, a sort takes long enough to be felt. */
export const SLICE_FROM = 50_000;

/** Above this share of moved rows, sorting all of them again is faster than placing each one. */
const MOVE_LIMIT = 8;

const UNFILTERED = {};

interface Filtered {
  /** Changes when every row was tested again, so a row no edit touched can have come or gone. */
  stamp: object;
  data: readonly unknown[];
  key: unknown;
  /** Places of the rows that pass; null without a filter. */
  rows: Uint32Array | null;
  /** How filter values that name no way to compare are read, by column. */
  samples: Map<string, { kind: ValueFilter; at: number }>;
}

/** What of a column says how it sorts and filters. */
const columnKey = (columns: readonly GridColumnMeta[], ids: readonly string[]): string =>
  JSON.stringify(
    ids.map((id) => {
      const column = columns.find((entry) => entry.id === id) as
        (GridColumnMeta & { sortable?: boolean; filterChoices?: unknown }) | undefined;
      if (column === undefined) return null;
      const { accessorKey, editor, format, options, locale, sortable, filterKind, filterChoices } =
        column as typeof column & { filterKind?: unknown };
      return [
        id,
        accessorKey,
        editor,
        format,
        options,
        locale,
        sortable,
        filterKind,
        filterChoices,
      ];
    }),
  );

/** Columns with a filter, each with the value that says how it compares and the one looked for. */
function activeFilters(filters: GridColumnFiltersState, columns: readonly GridColumnMeta[]) {
  const byId = new Map<string, { column: GridColumnMeta; first: unknown; last: unknown }>();
  for (const { id, value } of filters) {
    const known = byId.get(id);
    if (known !== undefined) {
      known.last = value;
      continue;
    }
    const column = columns.find((entry) => entry.id === id);
    if (column !== undefined) byId.set(id, { column, first: value, last: value });
  }
  return [...byId.values()];
}

function sampleOf(data: readonly unknown[], column: GridColumnMeta) {
  const read = valueReader(column);
  let at = 0;
  while (at < data.length && read(data[at]) == null) at += 1;
  return { kind: valueFilterOf(at < data.length ? read(data[at]) : undefined), at };
}

function rowTest<TData>(
  data: readonly unknown[],
  input: RowModelInput<TData>,
  samples: Filtered["samples"],
): (row: unknown) => boolean {
  const tests = activeFilters(input.columnFilters, input.columns).map(({ column, first, last }) => {
    const read = valueReader(column);
    const test = filterTest(column, first, last, () => {
      const sample = samples.get(column.id) ?? sampleOf(data, column);
      samples.set(column.id, sample);
      return sample.kind;
    });
    return (row: unknown) => test(read(row));
  });
  return (row) => {
    for (const test of tests) if (!test(row)) return false;
    return true;
  };
}

function range(length: number): Uint32Array {
  const rows = new Uint32Array(length);
  for (let index = 0; index < length; index += 1) rows[index] = index;
  return rows;
}

function filterRows<TData>(input: RowModelInput<TData>, before: Filtered | null): Filtered {
  const { index, columns, columnFilters, manualFiltering } = input;
  const { data } = index;
  const active = !manualFiltering && columnFilters.length > 0;
  const key = active
    ? [
        columnFilters,
        columnKey(
          columns,
          columnFilters.map(({ id }) => id),
        ),
      ]
    : null;
  const same = before !== null && sameValue(before.key, key);
  if (same && before.data === data) return before;
  if (!active) return { stamp: UNFILTERED, data, key, rows: null, samples: new Map() };

  const touched = same ? changedBetween(before.data, data) : null;
  if (touched !== null && before?.rows != null) {
    // A column's first value can have changed only when a row before it did.
    const sampled = [...before.samples].every(([id, { at }]) =>
      touched.every(
        (row) =>
          row > at || valueReader(columns.find((column) => column.id === id))(data[row]) == null,
      ),
    );
    if (sampled) {
      const test = rowTest(data, input, before.samples);
      const removed: number[] = [];
      const added: number[] = [];
      for (const row of touched) {
        const passes = test(data[row]);
        if (passes !== holdsRow(before.rows, row)) (passes ? added : removed).push(row);
      }
      const rows =
        removed.length === 0 && added.length === 0
          ? before.rows
          : moveRows(before.rows, data.length, removed, added, (a, b) => a - b);
      return { stamp: before.stamp, data, key, rows, samples: before.samples };
    }
  }
  const samples: Filtered["samples"] = new Map();
  const test = rowTest(data, input, samples);
  const found = new Uint32Array(data.length);
  let count = 0;
  for (let row = 0; row < data.length; row += 1) if (test(data[row])) found[count++] = row;
  return { stamp: {}, data, key, rows: found.slice(0, count), samples };
}

interface Ordered extends Sorted {
  data: readonly unknown[];
  key: unknown;
  stamp: object;
  rows: Uint32Array | null;
}

/** The first rows to sort, which say how a column without a fixed kind compares. */
function sampleRows<TData>(data: readonly TData[], rows: Uint32Array | null): TData[] {
  if (rows === null) return data.slice(0, 10);
  return Array.from(rows.subarray(0, 10), (row) => data[row]!);
}

/** What a sort that is not done yet was started for, and what it gives. */
interface Job extends Pick<Ordered, "data" | "key" | "stamp" | "rows">, Pending {
  result: Ordered | null;
  /** The order shown until then. */
  stale?: Uint32Array | null;
}

/**
 * The order from before for rows that were added or deleted since: the others stay where they
 * stood, and new ones come at the end.
 */
function keptOrder(before: Ordered, data: readonly unknown[], rows: Uint32Array | null) {
  const old = before.data;
  let head = 0;
  while (head < old.length && head < data.length && old[head] === data[head]) head += 1;
  let tail = 0;
  const limit = Math.min(old.length, data.length) - head;
  while (tail < limit && old[old.length - 1 - tail] === data[data.length - 1 - tail]) tail += 1;
  // Only the rows between the unchanged ends have to be looked up.
  const moved = new Map<unknown, number>();
  for (let row = head; row < data.length - tail; row += 1) moved.set(data[row], row);
  const wanted = new Uint8Array(data.length);
  if (rows === null) wanted.fill(1);
  else for (const row of rows) wanted[row] = 1;
  const order = new Uint32Array(data.length);
  let count = 0;
  const take = (row: number) => {
    if (wanted[row] === 1) {
      order[count++] = row;
      wanted[row] = 0;
    }
  };
  for (const row of before.order) {
    if (row < head) take(row);
    else if (row >= old.length - tail) take(row + data.length - old.length);
    else {
      const now = moved.get(old[row]);
      if (now !== undefined) take(now);
    }
  }
  for (let row = 0; row < data.length; row += 1) take(row);
  return order.subarray(0, count);
}

function orderRows<TData>(
  input: RowModelInput<TData>,
  filtered: Filtered,
  before: Ordered | null,
  job: Job | null,
): Ordered | Job | null {
  const { index, columns, sorting, manualSorting } = input;
  const { data } = index;
  if (manualSorting || sorting.length === 0 || data.length === 0) return null;
  const sorts = sortColumns(sorting, columns, sampleRows(data, filtered.rows));
  if (sorts.length === 0) return null;
  const key = [
    sorts.map(({ id, desc, kind }) => [id, desc, kind]),
    columnKey(
      columns,
      sorts.map(({ id }) => id),
    ),
  ];
  const { rows, stamp } = filtered;
  const same = before !== null && before.stamp === stamp && sameValue(before.key, key);
  if (same && before.data === data && before.rows === rows) return before;
  const moved = same ? moveSorted(data, rows, sorts, before) : null;
  if (moved !== null) return { ...moved, data, key, stamp, rows };
  const all = rows ?? range(data.length);
  if (input.slice !== true || all.length < SLICE_FROM) {
    return { ...finish(sortRows(data, all, sorts)), data, key, stamp, rows };
  }
  const running =
    job !== null &&
    job.data === data &&
    job.rows === rows &&
    job.stamp === stamp &&
    sameValue(job.key, key);
  if (running) return job.result ?? job;
  const work = sortRows(data, all, sorts, true);
  const started: Job = {
    data,
    key,
    stamp,
    rows,
    result: null,
    step: (ms) => {
      if (started.result !== null) return true;
      const until = performance.now() + ms;
      do {
        const step = work.next();
        if (step.done === true) {
          started.result = { ...step.value, data, key, stamp, rows };
          return true;
        }
      } while (performance.now() < until);
      return false;
    },
  };
  return started;
}

/** The order after an edit, moving only the rows it changed; null to sort everything again. */
function moveSorted(
  data: readonly unknown[],
  rows: Uint32Array | null,
  sorts: readonly SortColumn[],
  before: Ordered,
): Sorted | null {
  const touched = changedBetween(before.data, data);
  if (touched === null) return null;
  const removed: number[] = [];
  const added: number[] = [];
  for (const row of touched) {
    const was = before.rows === null || holdsRow(before.rows, row);
    const is = rows === null || holdsRow(rows, row);
    const stays =
      was && is && sorts.every(({ read }) => Object.is(read(before.data[row]), read(data[row])));
    if (stays) continue;
    if (was) removed.push(row);
    if (is) added.push(row);
  }
  if (removed.length === 0 && added.length === 0) return before;
  const { held } = before;
  // Rows compared in pairs have no place of their own to move to.
  if (held === null || added.length + removed.length > data.length / MOVE_LIMIT) return null;
  for (let at = 0; at < sorts.length; at += 1) {
    const sort = sorts[at]!;
    if (sort.kind !== "basic" && sort.kind !== "datetime") continue;
    for (const row of added) hold(held[at]!, sort, sort.read(data[row]));
    if (!hasRanks(sort, held[at]!)) return null;
  }
  const order = moveRows(before.order, data.length, removed, added, rowComparator(data, sorts));
  return { order, held };
}

function places<TData>(index: RowIndex<TData>, ids: readonly string[]): number[] {
  const found: number[] = [];
  for (const id of ids) {
    const at = index.indexOf(id);
    if (at !== -1) found.push(at);
  }
  return found;
}

/** `rows` with the held ones moved to the end. */
function withHeld(rows: Uint32Array | null, length: number, held: number[]): Uint32Array {
  const isHeld = new Uint8Array(length);
  for (const row of held) isHeld[row] = 1;
  const base = rows ?? range(length);
  const result = new Uint32Array(base.length + held.length);
  let count = 0;
  for (let index = 0; index < base.length; index += 1) {
    const row = base[index]!;
    if (isHeld[row] === 0) result[count++] = row;
  }
  result.set(held, count);
  return result.subarray(0, count + held.length);
}

/**
 * Works out the rows to show, keeping what it can from the time before: an edit that leaves the
 * sorted and filtered values as they are keeps the order.
 */
export function createRowModel<TData>(): (input: RowModelInput<TData>) => Rows<TData> {
  let filtered: Filtered | null = null;
  let ordered: Ordered | null = null;
  let job: Job | null = null;
  let server: { data: readonly unknown[]; ids: readonly string[]; order: Uint32Array } | null =
    null;
  let held: {
    base: Uint32Array | null;
    ids: readonly string[];
    identity: object;
    order: Uint32Array;
  } | null = null;
  let last: {
    index: RowIndex<TData>;
    order: Uint32Array | null;
    start: number;
    end: number;
    all: RowView<TData>;
    shown: RowView<TData>;
  } | null = null;

  const orderOf = (input: RowModelInput<TData>): Uint32Array | null => {
    const { index, rowOrder, heldIds } = input;
    const { data } = index;
    if (rowOrder !== undefined) {
      if (server === null || server.data !== data || server.ids !== rowOrder) {
        server = { data, ids: rowOrder, order: Uint32Array.from(places(index, rowOrder)) };
      }
      return server.order;
    }
    filtered = filterRows(input, filtered);
    const next = orderRows(input, filtered, ordered, job);
    let base: Uint32Array | null;
    if (next !== null && "step" in next) {
      job = next;
      // The rows keep standing as they did, also through a filter that is not sorted yet.
      next.stale ??=
        ordered === null
          ? filtered.rows
          : ordered.data.length === data.length
            ? ordered.order
            : keptOrder(ordered, data, filtered.rows);
      base = next.stale;
    } else {
      job = null;
      ordered = next;
      base = ordered?.order ?? filtered.rows;
    }
    // Without a sort or filter the rows stand where they were added.
    if (heldIds.length === 0 || (base === null && filtered.rows === null)) return base;
    const { identity } = index;
    if (held?.base !== base || held.ids !== heldIds || held.identity !== identity) {
      const order = withHeld(base, data.length, places(index, heldIds));
      held = { base, ids: heldIds, identity, order };
    }
    return held.order;
  };

  return (input) => {
    const { index, page } = input;
    const order = orderOf(input);
    const total = order?.length ?? index.count;
    const bounds = page === null ? null : pageBounds(page, total);
    const start = bounds?.start ?? 0;
    const end = bounds?.end ?? total;
    if (
      last === null ||
      last.index !== index ||
      last.order !== order ||
      last.start !== start ||
      last.end !== end
    ) {
      const all =
        last !== null && last.index === index && last.order === order
          ? last.all
          : rowView(index, order);
      const shown = start === 0 && end === total ? all : rowView(index, order, start, end);
      last = { index, order, start, end, all, shown };
    }
    const rows = input.rowOrder === undefined ? (filtered?.rows ?? null) : null;
    return {
      all: last.all,
      shown: last.shown,
      bounds,
      sample: () => sampleRows(index.data, rows),
      pending: input.rowOrder === undefined ? job : null,
    };
  };
}

/** The index identities whose IDs were checked. */
const checked = new WeakSet<object>();

/**
 * Reads the ID of every row once for rows not seen before: an unusable ID is refused at once,
 * and a default ID is that of the place a row had when it came in.
 */
export function readIds<TData>(index: RowIndex<TData>, getRowId: ReadId<TData> | undefined): void {
  if (checked.has(index.identity)) return;
  for (let row = 0; row < index.count; row += 1) {
    const id = index.idAt(row);
    // Throws with the reason.
    if (getRowId !== undefined && !isValidRowId(id)) resolveRowId(index.rowAt(row), row, getRowId);
  }
  checked.add(index.identity);
}
