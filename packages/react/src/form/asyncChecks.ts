import { cellKey } from "./binding.js";

/** Message for a cell whose async check failed or returned no usable result. */
export const CHECK_FAILED = "Couldn't check this value";

/** One cell to check, as `validateAsync` receives it. */
export interface GridAsyncCell<TData> {
  rowId: string;
  /** The draft row the value belongs to. */
  row: TData;
  value: unknown;
}

/** Checks values asynchronously; one message, or null for a valid value, per cell. */
export type GridAsyncValidate<TData> = (
  cells: GridAsyncCell<TData>[],
  context: { signal: AbortSignal },
) => Promise<(string | null)[]>;

/** The cells of one column that need a check. */
export interface ColumnChecks<TData> {
  validate: GridAsyncValidate<TData>;
  cells: GridAsyncCell<TData>[];
}

interface Result {
  value: unknown;
  message: string | null;
  failed: boolean;
}

interface Batch {
  controller: AbortController;
  /** Value checked per cell key. */
  values: Map<string, unknown>;
  done: Promise<void>;
}

/**
 * Runs the async checks of a form: one batch per column at a time. Results
 * belong to the value they were made for, so a late result for a value the
 * cell no longer holds is never used.
 */
export class AsyncChecks<TData> {
  private readonly results = new Map<string, Result>();
  private readonly batches = new Map<string, Batch>();

  /** `onChange` runs when batches start or end, so the form can show the state. */
  constructor(private readonly onChange: () => void) {}

  /** Starts, keeps or aborts batches so that exactly `needs` is being checked. */
  run(needs: Map<string, ColumnChecks<TData>>): void {
    let changed = false;
    for (const [columnId, batch] of this.batches) {
      if (needs.has(columnId)) continue;
      this.abort(columnId, batch);
      changed = true;
    }
    for (const [columnId, { validate, cells }] of needs) {
      const open = cells.filter(
        (cell) => this.resultOf(cell.rowId, columnId, cell.value) === undefined,
      );
      const running = this.batches.get(columnId);
      if (running !== undefined && sameCells(running.values, columnId, open)) continue;
      if (running !== undefined) this.abort(columnId, running);
      if (open.length > 0) this.start(columnId, validate, open);
      changed ||= running !== undefined || open.length > 0;
    }
    if (changed) this.onChange();
  }

  /** The result for the cell while it holds `value`. */
  resultOf(rowId: string, columnId: string, value: unknown): Result | undefined {
    if (this.results.size === 0) return undefined;
    const result = this.results.get(cellKey(rowId, columnId));
    return result !== undefined && Object.is(result.value, value) ? result : undefined;
  }

  /** Whether `value` of the cell is being checked. */
  isPending(rowId: string, columnId: string, value: unknown): boolean {
    const values = this.batches.get(columnId)?.values;
    if (values === undefined) return false;
    const key = cellKey(rowId, columnId);
    return values.has(key) && Object.is(values.get(key), value);
  }

  get hasResults(): boolean {
    return this.results.size > 0;
  }

  get busy(): boolean {
    return this.batches.size > 0;
  }

  /** Resolves when the batches running now have ended. */
  async settled(): Promise<void> {
    await Promise.all([...this.batches.values()].map((batch) => batch.done));
  }

  /** Lets failed checks run again. */
  forgetFailures(): void {
    for (const [key, result] of this.results) if (result.failed) this.results.delete(key);
  }

  abortAll(): void {
    for (const [columnId, batch] of this.batches) this.abort(columnId, batch);
  }

  private start(
    columnId: string,
    validate: GridAsyncValidate<TData>,
    cells: GridAsyncCell<TData>[],
  ) {
    const controller = new AbortController();
    const values = new Map(cells.map((cell) => [cellKey(cell.rowId, columnId), cell.value]));
    const record = (messages: (string | null)[] | null) => {
      cells.forEach((cell, index) => {
        const message = messages === null ? CHECK_FAILED : messages[index];
        this.results.set(cellKey(cell.rowId, columnId), {
          value: cell.value,
          message: message === undefined ? CHECK_FAILED : message,
          failed: messages === null || message === undefined,
        });
      });
    };
    const done = Promise.resolve()
      .then(() => validate(cells, { signal: controller.signal }))
      .then(
        (messages) => {
          if (controller.signal.aborted) return;
          const usable =
            Array.isArray(messages) &&
            messages.length === cells.length &&
            messages.every((message) => message === null || typeof message === "string");
          record(usable ? messages : null);
        },
        () => {
          if (!controller.signal.aborted) record(null);
        },
      )
      .finally(() => {
        if (this.batches.get(columnId) !== batch) return;
        this.batches.delete(columnId);
        this.onChange();
      });
    const batch: Batch = { controller, values, done };
    this.batches.set(columnId, batch);
  }

  private abort(columnId: string, batch: Batch) {
    batch.controller.abort();
    if (this.batches.get(columnId) === batch) this.batches.delete(columnId);
  }
}

function sameCells<TData>(
  values: Map<string, unknown>,
  columnId: string,
  cells: GridAsyncCell<TData>[],
): boolean {
  return (
    values.size === cells.length &&
    cells.every((cell) => {
      const key = cellKey(cell.rowId, columnId);
      return values.has(key) && Object.is(values.get(key), cell.value);
    })
  );
}
