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
  /** Value checked per row ID. */
  values: Map<string, unknown>;
  done: Promise<void>;
}

/**
 * Runs the async checks of a form: one batch per column at a time. Results
 * belong to the value they were made for, so a late result for a value the
 * cell no longer holds is never used.
 */
export class AsyncChecks<TData> {
  /** By column, then row ID: a paste can check half a million cells, too many to key by string. */
  private readonly results = new Map<string, Map<string, Result>>();
  private readonly flagged = new Map<string, Set<string>>();
  private readonly batches = new Map<string, Batch>();

  /** `onChange` runs when batches start or end, so the form can show the state. */
  constructor(private readonly onChange: () => void) {}

  /** The cells that have a message, by column: few, however many were checked. */
  *messages(): Generator<[columnId: string, rowId: string, result: Result]> {
    for (const [columnId, rows] of this.flagged) {
      for (const rowId of rows) yield [columnId, rowId, this.results.get(columnId)!.get(rowId)!];
    }
  }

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
      if (running !== undefined && sameCells(running.values, open)) continue;
      if (running !== undefined) this.abort(columnId, running);
      if (open.length > 0) this.start(columnId, validate, open);
      changed ||= running !== undefined || open.length > 0;
    }
    if (changed) this.onChange();
  }

  /** The result for the cell while it holds `value`. */
  resultOf(rowId: string, columnId: string, value: unknown): Result | undefined {
    const result = this.results.get(columnId)?.get(rowId);
    return result !== undefined && Object.is(result.value, value) ? result : undefined;
  }

  /** Whether `value` of the cell is being checked. */
  isPending(rowId: string, columnId: string, value: unknown): boolean {
    const values = this.batches.get(columnId)?.values;
    return values !== undefined && values.has(rowId) && Object.is(values.get(rowId), value);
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
    for (const [columnId, rows] of this.results) {
      for (const [rowId, result] of rows) {
        if (!result.failed) continue;
        rows.delete(rowId);
        this.flagged.get(columnId)?.delete(rowId);
      }
      if (rows.size === 0) this.results.delete(columnId);
    }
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
    const values = new Map(cells.map((cell) => [cell.rowId, cell.value]));
    const record = (messages: (string | null)[] | null) => {
      let rows = this.results.get(columnId);
      if (rows === undefined) this.results.set(columnId, (rows = new Map()));
      let flagged = this.flagged.get(columnId);
      if (flagged === undefined) this.flagged.set(columnId, (flagged = new Set()));
      cells.forEach((cell, index) => {
        const given = messages === null ? undefined : messages[index];
        const message = given === undefined ? CHECK_FAILED : given;
        rows.set(cell.rowId, { value: cell.value, message, failed: given === undefined });
        if (message === null) flagged.delete(cell.rowId);
        else flagged.add(cell.rowId);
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

function sameCells<TData>(values: Map<string, unknown>, cells: GridAsyncCell<TData>[]): boolean {
  return (
    values.size === cells.length &&
    cells.every((cell) => values.has(cell.rowId) && Object.is(values.get(cell.rowId), cell.value))
  );
}
