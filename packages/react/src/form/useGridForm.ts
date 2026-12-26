"use client";

import { diffRows, TransactionHistory } from "@niano/gridly-core";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { GridColumnDef } from "../components/types.js";
import { toCoreColumns } from "../data/writeCells.js";
import { prepareCellValue } from "../editing/cellValue.js";
import {
  cellKey,
  createFormBinding,
  HISTORY_LIMIT,
  type GridFormBinding,
  type GridNavigator,
} from "./binding.js";
import { cellTypeOf } from "../cellTypes/index.js";
import { mergeLabels, type GridLabelOverrides, type GridLabels } from "../labels.js";
import { AsyncChecks, type ColumnChecks } from "./asyncChecks.js";

/** One cell whose draft value differs from the original data. */
export interface GridCellChange {
  rowId: string;
  columnId: string;
  /** Value in the original data. */
  previous: unknown;
  /** Value in the draft. */
  next: unknown;
}

export interface UseGridFormOptions<TData> {
  /**
   * Original rows. Read on the first render only; call `reset(nextData)` to
   * start again from new rows.
   */
  initialData: TData[];
  columns: GridColumnDef<TData>[];
  /** Required: changes are matched to rows by these IDs. */
  getRowId: (row: TData, index: number) => string;
  /**
   * Called by `submit` with every change, once no cell has an error. Return or
   * resolve `{ errors }` to reject cells; throw or reject to report a failure.
   */
  onSubmit?: (
    submission: GridSubmission<TData>,
  ) => void | GridSubmitResult | Promise<void | GridSubmitResult>;
  /** Texts for the errors of the built-in cell types: the `cells` group. As `labels` of `Grid`. */
  labels?: GridLabelOverrides;
}

/** A cell whose draft value is not valid. */
export interface GridCellError {
  rowId: string;
  columnId: string;
  message: string;
  /**
   * `validation`: the column's own rules; `async`: its `validateAsync`;
   * `server`: returned by `onSubmit`.
   */
  source: "validation" | "async" | "server";
}

/** A cell `onSubmit` rejects, with the reason to show. */
export interface GridServerError {
  rowId: string;
  columnId: string;
  message: string;
}

/** What `onSubmit` receives. */
export interface GridSubmission<TData> {
  /** The draft as submitted: every row, edited or not. */
  data: TData[];
  /** The changed cells, as in `form.changes`. */
  changes: GridCellChange[];
  /** The rows with at least one change, in data order. */
  changedRows: TData[];
}

/** What `onSubmit` can return. */
export interface GridSubmitResult {
  /** Cells to report as errors; any entry leaves the whole draft unsaved. */
  errors?: GridServerError[];
}

/** How a call to `submit` ended. */
export type GridSubmitOutcome =
  /** Saved: the submitted data is now the original data. */
  | { status: "submitted" }
  /** Nothing changed, so `onSubmit` was not called. */
  | { status: "unchanged" }
  /** Another submit is still running; this one did nothing. */
  | { status: "busy" }
  /** Cells have errors, so `onSubmit` was not called. */
  | { status: "blocked"; errors: GridCellError[] }
  /** `onSubmit` returned cell errors; the draft is kept. */
  | { status: "rejected"; errors: GridCellError[] }
  /** `onSubmit` threw or rejected; the draft is kept. */
  | { status: "failed"; error: unknown };

/** How a call to `undo` or `redo` ended. */
export type GridHistoryOutcome =
  /** One step was undone or redone and the new rows went to the form. */
  | { status: "applied" }
  /** Nothing to undo or redo. */
  | { status: "empty" }
  /** The rows changed since the edit, so that step was dropped and nothing was written. */
  | { status: "conflict" }
  /** No grid shows the form, so there is no history to step through. */
  | { status: "unmounted" };

/** Props to spread on `Grid`. */
export interface GridFormGridProps<TData> {
  data: TData[];
  columns: GridColumnDef<TData>[];
  getRowId: (row: TData, index: number) => string;
  onDataChange: (nextData: TData[]) => void;
  /** Makes the grid keep invalid edits and report them as errors. */
  form: GridFormBinding;
}

export interface GridForm<TData> {
  /** The draft: the original rows with every edit applied. */
  data: TData[];
  gridProps: GridFormGridProps<TData>;
  /** Cells that differ from the original data, in row order, then column order. */
  changes: GridCellChange[];
  /** Whether any cell differs from the original data. */
  isDirty: boolean;
  /**
   * Cells whose value fails validation, and cells `onSubmit` rejected while
   * they keep the rejected value. In data order, then column order.
   */
  errors: GridCellError[];
  /**
   * Sends every change to `onSubmit` once no cell has an error, including
   * cells in rows a filter hides. A second call while one runs does nothing.
   */
  submit: () => Promise<GridSubmitOutcome>;
  /**
   * Whether a submit is running: waiting for async checks, or for `onSubmit`.
   * Edits made meanwhile stay changes after it succeeds.
   */
  isSubmitting: boolean;
  /** Cells whose value `validateAsync` is checking. */
  pendingCells: { rowId: string; columnId: string }[];
  /** Whether any `validateAsync` check is running. */
  isValidating: boolean;
  /**
   * Scrolls to a cell, makes it active and focuses it. Clears the column
   * filters first when they hide its row. False when no grid shows the form,
   * the cell is not in the data, or the filters stay.
   */
  goToCell: (address: { rowId: string; columnId: string }) => boolean;
  /**
   * Undoes the last edit made in the grid, as Ctrl+Z does. The outcome says
   * whether anything happened.
   */
  undo: () => GridHistoryOutcome;
  /** Redoes the last undone edit, as Ctrl+Shift+Z does. */
  redo: () => GridHistoryOutcome;
  /**
   * Whether the history holds an edit to undo. `reset` and new data keep the
   * history, so `undo` can still end as `conflict` or `empty` when the step no longer fits.
   */
  canUndo: boolean;
  /** Whether there is an undone edit to redo. */
  canRedo: boolean;
  /** Drops the draft. With `nextData`, also makes those rows the new original data. */
  reset: (nextData?: TData[]) => void;
}

interface FormState<TData> {
  base: TData[];
  data: TData[];
  /** Errors that hold while the cell keeps `value`. */
  stored: StoredError[];
}

interface StoredError {
  rowId: string;
  columnId: string;
  value: unknown;
  message: string;
  source: GridCellError["source"];
}

/**
 * Holds the draft of a bulk-edit table and reports which cells differ from
 * the original rows. `Grid` stays controlled: the hook owns `data` in place
 * of the consumer, and changes are worked out by comparing, so an edit that
 * is undone or typed back to its original value is no longer a change.
 */
export function useGridForm<TData>({
  initialData,
  columns,
  getRowId,
  onSubmit,
  labels: labelOverrides,
}: UseGridFormOptions<TData>): GridForm<TData> {
  const cellLabels = useMemo(() => mergeLabels(labelOverrides).cells, [labelOverrides]);
  const [state, setState] = useState<FormState<TData>>(() => ({
    base: initialData,
    data: initialData,
    stored: [],
  }));
  const { base, data, stored } = state;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onDataChange = useCallback((nextData: TData[]) => {
    setState((current) => ({ ...current, data: nextData }));
  }, []);

  // The grid records into this history; the form keeps it so buttons can read it.
  const [history] = useState(() => new TransactionHistory<unknown>({ limit: HISTORY_LIMIT }));
  const [, historyChanged] = useReducer((version: number) => version + 1, 0);

  const reset = useCallback((nextData?: TData[]) => {
    setState((current) => {
      const nextBase = nextData ?? current.base;
      return { base: nextBase, data: nextBase, stored: [] };
    });
  }, []);

  const changes = useMemo(() => {
    const toRows = (rows: TData[]) =>
      rows.map((row, index) => ({ id: getRowId(row, index), data: row }));
    return diffRows(toRows(base), toRows(data), toCoreColumns(columns)).map(
      ({ address, previous, next }) => ({ ...address, previous, next }),
    );
  }, [base, data, columns, getRowId]);

  const lookup = useMemo(() => cellLookup(data, columns, getRowId), [data, columns, getRowId]);

  const syncErrors = useMemo(
    () => validationErrors(changes, columns, lookup, cellLabels),
    [changes, columns, lookup, cellLabels],
  );

  // Submit and the checks read the latest render, not the one it was created in.
  const latest = useRef({ data, changes, syncErrors, stored, onSubmit, lookup });
  latest.current = { data, changes, syncErrors, stored, onSubmit, lookup };

  const [checkVersion, checksSettled] = useReducer((version: number) => version + 1, 0);
  const [checks] = useState(() => new AsyncChecks<TData>(checksSettled));
  useEffect(() => () => checks.abortAll(), [checks]);

  const errors = useMemo(
    () => collectErrors(changes, syncErrors, checks, stored, lookup),
    // A settled check changes `checks` in place.
    [changes, syncErrors, checks, stored, lookup, checkVersion],
  );

  const needs = useCallback(
    () =>
      asyncNeeds(latest.current.changes, latest.current.syncErrors, columns, latest.current.lookup),
    [columns],
  );
  useEffect(() => {
    checks.run(needs());
  }, [checks, needs, changes, syncErrors]);

  const pendingCells = useMemo(
    () =>
      changes
        .filter((change) => checks.isPending(change.rowId, change.columnId, change.next))
        .map(({ rowId, columnId }) => ({ rowId, columnId })),
    // A started or settled check changes `checks` in place.
    [changes, checks, checkVersion],
  );

  const navigator = useRef<GridNavigator | null>(null);
  const register = useCallback((next: GridNavigator | null) => {
    navigator.current = next;
  }, []);
  const goToCell = useCallback(
    (address: { rowId: string; columnId: string }) => navigator.current?.goToCell(address) ?? false,
    [],
  );

  const step = useCallback(
    (direction: "undo" | "redo"): GridHistoryOutcome =>
      navigator.current?.stepHistory(direction) ?? { status: "unmounted" },
    [],
  );
  const undo = useCallback(() => step("undo"), [step]);
  const redo = useCallback(() => step("redo"), [step]);

  const binding = useMemo(() => {
    const rows = new Map(base.map((row, index) => [getRowId(row, index), row]));
    const fields = new Map(columns.map((column) => [column.id, column.accessorKey ?? column.id]));
    const changed = new Set(changes.map((change) => cellKey(change.rowId, change.columnId)));
    const messages = new Map(
      errors.map((error) => [cellKey(error.rowId, error.columnId), error.message]),
    );
    const pending = new Set(pendingCells.map((cell) => cellKey(cell.rowId, cell.columnId)));
    return createFormBinding({
      originalValue: (rowId, columnId) => {
        const field = fields.get(columnId);
        const row = rows.get(rowId) as Record<string, unknown> | undefined;
        return field === undefined ? undefined : row?.[field];
      },
      isChanged: (rowId, columnId) => changed.has(cellKey(rowId, columnId)),
      errorOf: (rowId, columnId) => messages.get(cellKey(rowId, columnId)),
      isPending: (rowId, columnId) => pending.has(cellKey(rowId, columnId)),
      register,
      history: () => history,
      historyChanged,
    });
  }, [base, columns, getRowId, changes, errors, pendingCells, register]);

  const submitting = useRef(false);

  const submit = useCallback(async (): Promise<GridSubmitOutcome> => {
    if (submitting.current) return { status: "busy" };
    submitting.current = true;
    setIsSubmitting(true);
    try {
      // Failed checks run again, and every check has to end first.
      checks.forgetFailures();
      for (;;) {
        checks.run(needs());
        if (!checks.busy) break;
        await checks.settled();
      }
      checksSettled();
      const current = latest.current;
      const blocking = collectErrors(
        current.changes,
        current.syncErrors,
        checks,
        current.stored,
        current.lookup,
      );
      if (blocking.length > 0) return { status: "blocked", errors: blocking };
      const { data: snapshot, changes: submitted, onSubmit: send } = current;
      if (submitted.length === 0 || send === undefined) return { status: "unchanged" };
      const changedIds = new Set(submitted.map((change) => change.rowId));
      const changedRows = snapshot.filter((row, index) => changedIds.has(getRowId(row, index)));
      const result = await send({ data: snapshot, changes: submitted, changedRows });
      const rejected = result?.errors ?? [];
      if (rejected.length > 0) {
        const values = latest.current.lookup.of(snapshot);
        const entries = rejected.map(({ rowId, columnId, message }) => ({
          rowId,
          columnId,
          message,
          value: values(rowId, columnId),
          source: "server" as const,
        }));
        setState((current) => ({
          ...current,
          stored: [...withoutServer(current.stored), ...entries],
        }));
        return {
          status: "rejected",
          errors: entries.map(({ rowId, columnId, message, source }) => ({
            rowId,
            columnId,
            message,
            source,
          })),
        };
      }
      // Edits made while waiting stay changes against the submitted rows.
      setState((current) => ({
        ...current,
        base: snapshot,
        stored: withoutServer(current.stored),
      }));
      return { status: "submitted" };
    } catch (error) {
      return { status: "failed", error };
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }, [getRowId, checks, needs]);

  return {
    data,
    gridProps: { data, columns, getRowId, onDataChange, form: binding },
    changes,
    isDirty: changes.length > 0,
    errors,
    submit,
    isSubmitting,
    pendingCells,
    isValidating: pendingCells.length > 0,
    goToCell,
    undo,
    redo,
    canUndo: history.canUndo(),
    canRedo: history.canRedo(),
    reset,
  };
}

/**
 * Changed cells that fail the column's own validation, and the other cells of
 * those rows whose validator reads the row: a new start date can make an
 * untouched end date wrong.
 */
function validationErrors<TData>(
  changes: GridCellChange[],
  columns: GridColumnDef<TData>[],
  lookup: Lookup<TData>,
  labels: GridLabels["cells"],
): GridCellError[] {
  const byId = new Map(columns.map((column) => [column.id, column]));
  const found: GridCellError[] = [];
  const check = (rowId: string, columnId: string, original: unknown, value: unknown) => {
    const column = byId.get(columnId);
    // Text left in a number or date cell is reported as the value it failed to be.
    const asText = typeof value === "string" && cellTypeOf(column, original).textIsUnread;
    const row = lookup.rowOf(rowId);
    const parse = asText ? "paste" : undefined;
    const prepared = prepareCellValue(column, original, value, parse, row, labels);
    if (!prepared.ok)
      found.push({ rowId, columnId, message: prepared.message, source: "validation" });
  };
  for (const { rowId, columnId, previous, next } of changes) check(rowId, columnId, previous, next);

  const readsRow = columns.filter((column) => (column.validate?.length ?? 0) > 1);
  if (readsRow.length === 0) return found;
  const changed = new Set(changes.map((change) => cellKey(change.rowId, change.columnId)));
  for (const rowId of new Set(changes.map((change) => change.rowId))) {
    for (const { id } of readsRow) {
      if (changed.has(cellKey(rowId, id))) continue;
      const value = lookup.valueOf(rowId, id);
      check(rowId, id, value, value);
    }
  }
  return found;
}

type Lookup<TData> = ReturnType<typeof cellLookup<TData>>;

/** Every error of the form, one per cell, in data order, then column order. */
function collectErrors<TData>(
  changes: GridCellChange[],
  syncErrors: GridCellError[],
  checks: AsyncChecks<TData>,
  stored: StoredError[],
  lookup: Lookup<TData>,
): GridCellError[] {
  const found = new Map(syncErrors.map((error) => [cellKey(error.rowId, error.columnId), error]));
  for (const { rowId, columnId, next } of changes) {
    const key = cellKey(rowId, columnId);
    const message = found.has(key) ? null : checks.resultOf(rowId, columnId, next)?.message;
    if (message != null) found.set(key, { rowId, columnId, message, source: "async" });
  }
  for (const entry of stored) {
    const key = cellKey(entry.rowId, entry.columnId);
    if (found.has(key) || !Object.is(lookup.valueOf(entry.rowId, entry.columnId), entry.value)) {
      continue;
    }
    const { rowId, columnId, message, source } = entry;
    found.set(key, { rowId, columnId, message, source });
  }
  return [...found.values()].sort(lookup.compare);
}

/** Changed cells that pass validation, per column with `validateAsync`. */
function asyncNeeds<TData>(
  changes: GridCellChange[],
  syncErrors: GridCellError[],
  columns: GridColumnDef<TData>[],
  lookup: Lookup<TData>,
): Map<string, ColumnChecks<TData>> {
  const invalid = new Set(syncErrors.map((error) => cellKey(error.rowId, error.columnId)));
  const needs = new Map<string, ColumnChecks<TData>>();
  for (const column of columns) {
    const validate = column.validateAsync;
    if (validate === undefined) continue;
    const cells = changes
      .filter((change) => change.columnId === column.id)
      .filter((change) => !invalid.has(cellKey(change.rowId, change.columnId)))
      .map((change) => ({
        rowId: change.rowId,
        row: lookup.rowOf(change.rowId) as TData,
        value: change.next,
      }));
    needs.set(column.id, { validate, cells });
  }
  return needs;
}

function withoutServer(stored: StoredError[]): StoredError[] {
  return stored.filter((entry) => entry.source !== "server");
}

/** Reads cells of a version of the rows by ID, and orders cells as the rows and columns are. */
function cellLookup<TData>(
  data: TData[],
  columns: GridColumnDef<TData>[],
  getRowId: (row: TData, index: number) => string,
) {
  const fields = new Map(columns.map((column) => [column.id, column.accessorKey ?? column.id]));
  const columnOrder = new Map(columns.map((column, index) => [column.id, index]));
  const of = (rows: TData[]) => {
    const byId = new Map(rows.map((row, index) => [getRowId(row, index), row]));
    return (rowId: string, columnId: string): unknown => {
      const field = fields.get(columnId);
      const row = byId.get(rowId) as Record<string, unknown> | undefined;
      return field === undefined ? undefined : row?.[field];
    };
  };
  const rowOrder = new Map(data.map((row, index) => [getRowId(row, index), index]));
  const position = (cell: { rowId: string; columnId: string }) =>
    (rowOrder.get(cell.rowId) ?? data.length) * (columns.length + 1) +
    (columnOrder.get(cell.columnId) ?? columns.length);
  const rowsById = new Map(data.map((row, index) => [getRowId(row, index), row]));
  return {
    of,
    valueOf: of(data),
    rowOf: (rowId: string) => rowsById.get(rowId),
    compare: (a: { rowId: string; columnId: string }, b: { rowId: string; columnId: string }) =>
      position(a) - position(b),
  };
}
