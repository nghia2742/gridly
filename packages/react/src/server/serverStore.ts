import type { GridColumnFiltersState, GridSortingState } from "../components/types.js";
import type { GridServerRequest, GridServerResult, KeptRows, ServerView } from "./types.js";

/** Shortest time between two rounds of requests while the user scrolls, in milliseconds. */
const SCROLL_INTERVAL = 100;

/**
 * How often in a row the blocks in view are loaded again because the row count moved. A table
 * that gets rows all the time would never settle otherwise.
 */
const MAX_REALIGNMENTS = 3;

export interface ServerStoreOptions<TData> {
  getRows: (request: GridServerRequest) => Promise<GridServerResult<TData>>;
  getRowId: (row: TData) => string;
}

/**
 * Rows that stay loaded away from the view. Every row that arrives costs time for all rows that
 * are there, so without a limit a long scroll gets slower and slower.
 */
export const SPARE_ROWS = 5000;

interface Query {
  sorting: GridSortingState;
  filters: GridColumnFiltersState;
  /** Something else than the filters can leave rows out, such as a search box. */
  searched?: boolean;
}

const isFiltered = ({ filters, searched }: Query) => filters.length > 0 || searched === true;

interface Block<TData> {
  rows: readonly TData[];
  ids: readonly string[];
  /** Order of arrival: of two blocks with the same row, the newer one has it. */
  arrival: number;
  /** When it was last in view, counted by `views`. */
  seen: number;
}

/** Blocks that belong together: one sort, one filter, one state of the server. */
interface Loaded<TData> {
  blocks: Map<number, Block<TData>>;
  rowCount: number | null;
  totals: Record<string, unknown> | undefined;
}

const nothing = <TData>(): Loaded<TData> => ({
  blocks: new Map(),
  rowCount: null,
  totals: undefined,
});

/**
 * Loads blocks of rows and keeps them until the sort, the filters or the server's rows change,
 * or until too many are loaded.
 * Every response is matched to the request that is still open for its block, so an answer that
 * was overtaken is dropped whatever order they come in.
 */
export class ServerStore<TData> {
  /** The latest options; the hook writes them on every render. */
  options: ServerStoreOptions<TData>;
  private readonly pageSize: number;
  private query: Query;
  private key: string;
  private version = 0;
  private shown: Loaded<TData> = nothing();
  /** Fills up while a refresh runs; the old rows stay in view until it has those in view. */
  private next: Loaded<TData> | null = null;
  private readonly requests = new Map<number, AbortController>();
  private readonly failed = new Map<number, unknown>();
  /** Positions in view; `end` is not included. */
  private range = { start: 0, end: 1 };
  private arrivals = 0;
  private views = 0;
  private keeper: (() => KeptRows) | null = null;
  private started = 0;
  private running = false;
  private held = false;
  /** Rows moved on the server while the view was held. */
  private outdated = false;
  private realigned = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private runAgain = false;
  private readonly listeners = new Set<() => void>();
  private view: ServerView<TData>;
  /** Whether `positions`, `ids` and `rows` of the view are out of date. */
  private rowsChanged = false;

  constructor(options: ServerStoreOptions<TData>, pageSize: number, key: string, query: Query) {
    this.options = options;
    this.pageSize = Math.max(1, Math.floor(pageSize) || 1);
    this.key = key;
    this.query = query;
    this.view = {
      version: 0,
      rowCount: null,
      positions: [],
      ids: [],
      rows: [],
      totals: undefined,
      filtered: isFiltered(query),
      loading: true,
      failure: null,
    };
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getView = (): ServerView<TData> => this.view;

  /**
   * Starts loading a moment later: StrictMode stops and starts again right after the first
   * start, and that must not send the first request twice.
   */
  start(): void {
    const run = ++this.started;
    void Promise.resolve().then(() => {
      if (run !== this.started) return;
      this.running = true;
      this.run();
    });
  }

  stop(): void {
    this.started += 1;
    this.running = false;
    this.abortAll();
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.runAgain = false;
  }

  /** Another sort or filter: nothing loaded so far says anything about the new order. */
  setQuery(key: string, query: Query): void {
    if (key === this.key) return;
    this.key = key;
    this.query = query;
    this.version += 1;
    this.abortAll();
    this.failed.clear();
    this.shown = nothing();
    this.next = null;
    this.outdated = false;
    this.realigned = 0;
    this.range = { start: 0, end: 1 };
    this.rowsChanged = true;
    this.run();
  }

  readonly setRange = (start: number, end: number): void => {
    if (this.range.start === start && this.range.end === end) return;
    this.range = { start, end };
    if (this.timer !== null) {
      this.runAgain = true;
      return;
    }
    this.run();
    // The first move loads at once; the ones that follow wait for each other.
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.runAgain) return;
      this.runAgain = false;
      this.run();
    }, SCROLL_INTERVAL);
  };

  readonly setKeeper = (keeper: (() => KeptRows) | null): void => {
    this.keeper = keeper;
  };

  readonly setHeld = (held: boolean): void => {
    if (this.held === held) return;
    this.held = held;
    if (held) return;
    if (this.outdated) this.refresh();
    else this.run();
  };

  /** Loads the rows in view again and forgets the others. The old rows stay until then. */
  readonly refresh = (): void => {
    this.abortAll();
    this.failed.clear();
    this.outdated = false;
    this.realigned = 0;
    if (this.shown.rowCount !== null) this.next = nothing();
    this.run();
  };

  readonly retry = (): void => {
    this.failed.clear();
    this.run();
  };

  private abortAll(): void {
    const open = [...this.requests.values()];
    // Emptied first: an abort can reject at once, and that is not a failure to report.
    this.requests.clear();
    for (const controller of open) controller.abort();
  }

  /** The blocks that have to be there to show the rows in view. */
  private wanted(): number[] {
    const count = (this.next ?? this.shown).rowCount;
    const rowCount = count ?? this.shown.rowCount;
    if (count === null && !rowCount) return [0];
    if (!rowCount) return [];
    const last = rowCount - 1;
    const from = Math.floor(Math.max(0, Math.min(this.range.start, last)) / this.pageSize);
    const to = Math.floor(Math.max(0, Math.min(this.range.end - 1, last)) / this.pageSize);
    return Array.from({ length: Math.max(1, to - from + 1) }, (_, index) => from + index);
  }

  /** Brings requests in line with the rows in view, and tells the listeners. */
  private run(): void {
    if (this.running) {
      if (this.next !== null) this.finishRefresh();
      const wanted = this.wanted();
      for (const [block, controller] of [...this.requests]) {
        if (wanted.includes(block)) continue;
        this.requests.delete(block);
        controller.abort();
      }
      const { blocks } = this.next ?? this.shown;
      this.views += 1;
      for (const block of wanted) {
        const known = blocks.get(block);
        if (known !== undefined) known.seen = this.views;
        if (blocks.has(block) || this.requests.has(block) || this.failed.has(block)) continue;
        void this.request(block);
      }
    }
    this.publish();
  }

  private finishRefresh(): void {
    if (this.held || this.next === null || this.next.rowCount === null) return;
    const { blocks } = this.next;
    if (!this.wanted().every((block) => blocks.has(block))) return;
    this.shown = this.next;
    this.next = null;
    this.realigned = 0;
    this.rowsChanged = true;
  }

  private async request(block: number): Promise<void> {
    const controller = new AbortController();
    this.requests.set(block, controller);
    const start = block * this.pageSize;
    const count = (this.next ?? this.shown).rowCount;
    const end = Math.min(start + this.pageSize, count ?? Infinity);
    const isOpen = () => this.requests.get(block) === controller;
    try {
      const result = await this.options.getRows({
        start,
        end,
        sorting: this.query.sorting,
        filters: this.query.filters,
        signal: controller.signal,
      });
      if (!isOpen()) return;
      this.accept(block, result);
      this.requests.delete(block);
    } catch (error) {
      if (!isOpen()) return;
      this.requests.delete(block);
      this.failed.set(block, error);
    }
    this.run();
  }

  private accept(block: number, result: GridServerResult<TData>): void {
    const { rows, totals } = result;
    let { rowCount } = result;
    if (!Array.isArray(rows) || !Number.isInteger(rowCount) || rowCount < 0) {
      throw new Error("Gridly: getRows has to resolve to { rows, rowCount }.");
    }
    let target = this.next ?? this.shown;
    const moved = target.rowCount !== null && target.rowCount !== rowCount;
    if (moved && this.held && target.rowCount !== null) {
      // Taking blocks away could take the open editor away: refreshed once it closes.
      this.outdated = true;
      rowCount = target.rowCount;
    }
    if (moved && !this.held && this.realigned < MAX_REALIGNMENTS) {
      // Rows came or went on the server, so no block loaded before may line up with this one.
      // Those in view load again, and the old rows stay until they are all there.
      this.realigned += 1;
      target = this.next = { ...nothing(), totals: target.totals };
    }
    target.rowCount = rowCount;
    const due = (index: number) =>
      Math.max(0, Math.min(this.pageSize, rowCount - index * this.pageSize));
    const taken = rows.slice(0, due(block));
    if (taken.length < due(block)) {
      console.error(
        `Gridly: getRows returned ${rows.length} rows from ${block * this.pageSize} on, but ` +
          `rowCount says there are ${due(block)}. The missing ones stay empty until a refresh.`,
      );
    }
    if (moved && !this.held) {
      const wanted = this.wanted();
      for (const [index, { rows: known }] of [...target.blocks]) {
        if (!wanted.includes(index) || known.length !== due(index)) target.blocks.delete(index);
      }
    }
    if (totals !== undefined) target.totals = totals;
    target.blocks.set(block, {
      rows: taken,
      ids: taken.map((row) => this.options.getRowId(row)),
      arrival: ++this.arrivals,
      seen: this.views,
    });
    if (target !== this.shown) return;
    this.rowsChanged = true;
    this.dropSpare();
  }

  /** Drops the blocks that were in view the longest time ago; they load again when needed. */
  private dropSpare(): void {
    const { blocks } = this.shown;
    const sizeOf = (list: Iterable<Block<TData>>) =>
      [...list].reduce((sum, { rows }) => sum + rows.length, 0);
    if (sizeOf(blocks.values()) <= SPARE_ROWS) return;
    const { has, ranges } = this.keeper?.() ?? { has: () => false, ranges: [] };
    const kept = new Set(this.wanted());
    if (ranges.length > 0) {
      const blockOf = new Map(
        [...blocks].flatMap(([index, { ids }]) => ids.map((id) => [id, index] as const)),
      );
      for (const [from, to] of ranges) {
        const a = blockOf.get(from);
        const b = blockOf.get(to);
        if (a === undefined || b === undefined) continue;
        for (let index = Math.min(a, b); index <= Math.max(a, b); index += 1) kept.add(index);
      }
    }
    const spare = [...blocks]
      .filter(([index, { ids }]) => !kept.has(index) && !ids.some(has))
      .sort(([, a], [, b]) => a.seen - b.seen);
    let count = sizeOf(spare.map(([, block]) => block));
    for (const [index, { rows }] of spare) {
      if (count <= SPARE_ROWS) break;
      blocks.delete(index);
      count -= rows.length;
    }
  }

  private publish(): void {
    const failure = this.failed.size === 0 ? null : { error: [...this.failed.values()][0] };
    const waiting = this.next !== null || this.shown.rowCount === null;
    const loading = this.requests.size > 0 || (waiting && failure === null);
    const sameFailure =
      (this.view.failure === null) === (failure === null) &&
      Object.is(this.view.failure?.error, failure?.error);
    if (!this.rowsChanged && loading === this.view.loading && sameFailure) return;
    this.view = {
      ...this.view,
      ...(this.rowsChanged ? this.readRows() : {}),
      loading,
      failure: sameFailure ? this.view.failure : failure,
    };
    this.rowsChanged = false;
    for (const listener of this.listeners) listener();
  }

  /**
   * Pages of a list that changes, or that is sorted without a unique column, can both hold the
   * same row. It is shown once, where it arrived last; its other place stays empty.
   */
  private readRows() {
    const { blocks, rowCount, totals } = this.shown;
    const placeOf = new Map<string, number>();
    let repeated: string | undefined;
    for (const [index, block] of [...blocks].sort(([, a], [, b]) => b.arrival - a.arrival)) {
      block.ids.forEach((id, offset) => {
        if (placeOf.has(id)) repeated = id;
        else placeOf.set(id, index * this.pageSize + offset);
      });
    }
    if (repeated !== undefined) {
      console.error(
        `Gridly: getRows returned the row ${JSON.stringify(repeated)} at two places. End the ` +
          "sort on the server with a unique column, or call refresh() when the rows changed.",
      );
    }
    const positions: number[] = [];
    const ids: string[] = [];
    const rows: TData[] = [];
    for (const [index, block] of [...blocks].sort(([a], [b]) => a - b)) {
      block.ids.forEach((id, offset) => {
        const position = index * this.pageSize + offset;
        if (placeOf.get(id) !== position) return;
        positions.push(position);
        ids.push(id);
        rows.push(block.rows[offset] as TData);
      });
    }
    const filtered = isFiltered(this.query);
    return { version: this.version, rowCount, totals, filtered, positions, ids, rows };
  }
}
