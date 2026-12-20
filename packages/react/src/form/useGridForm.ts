"use client";

import { diffRows } from "@gridly/core";
import { useCallback, useMemo, useRef, useState } from "react";
import type { GridColumnDef } from "../components/types.js";
import { toCoreColumns } from "../data/writeCells.js";
import { prepareCellValue } from "../editing/cellValue.js";
import { cellKey, createFormBinding, type GridFormBinding, type GridNavigator } from "./binding.js";
import { cellKind } from "../components/columnValidate.js";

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
}

/** A cell whose draft value is not valid. */
export interface GridCellError {
  rowId: string;
  columnId: string;
  message: string;
  /** `validation`: the column's own rules; `server`: returned by `onSubmit`. */
  source: "validation" | "server";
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
  /** Whether `onSubmit` is running. Edits made meanwhile stay changes after it succeeds. */
  isSubmitting: boolean;
  /**
   * Scrolls to a cell, makes it active and focuses it. Clears the column
   * filters first when they hide its row. False when no grid shows the form,
   * the cell is not in the data, or the filters stay.
   */
  goToCell: (address: { rowId: string; columnId: string }) => boolean;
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
}: UseGridFormOptions<TData>): GridForm<TData> {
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

  const errors = useMemo(() => {
    const byId = new Map(columns.map((column) => [column.id, column]));
    const found = new Map<string, GridCellError>();
    for (const change of changes) {
      const column = byId.get(change.columnId);
      // Text left in a number cell is reported as the number it failed to be.
      const asText =
        typeof change.next === "string" && cellKind(column, change.previous) === "number";
      const prepared = prepareCellValue(
        column,
        change.previous,
        change.next,
        asText ? "paste" : undefined,
      );
      if (!prepared.ok) {
        const { rowId, columnId } = change;
        found.set(cellKey(rowId, columnId), {
          rowId,
          columnId,
          message: prepared.message,
          source: "validation",
        });
      }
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
  }, [changes, columns, stored, lookup]);

  const navigator = useRef<GridNavigator | null>(null);
  const register = useCallback((next: GridNavigator | null) => {
    navigator.current = next;
  }, []);
  const goToCell = useCallback(
    (address: { rowId: string; columnId: string }) => navigator.current?.goToCell(address) ?? false,
    [],
  );

  const binding = useMemo(() => {
    const rows = new Map(base.map((row, index) => [getRowId(row, index), row]));
    const fields = new Map(columns.map((column) => [column.id, column.accessorKey ?? column.id]));
    const changed = new Set(changes.map((change) => cellKey(change.rowId, change.columnId)));
    const messages = new Map(
      errors.map((error) => [cellKey(error.rowId, error.columnId), error.message]),
    );
    return createFormBinding({
      originalValue: (rowId, columnId) => {
        const field = fields.get(columnId);
        const row = rows.get(rowId) as Record<string, unknown> | undefined;
        return field === undefined ? undefined : row?.[field];
      },
      isChanged: (rowId, columnId) => changed.has(cellKey(rowId, columnId)),
      errorOf: (rowId, columnId) => messages.get(cellKey(rowId, columnId)),
      register,
    });
  }, [base, columns, getRowId, changes, errors, register]);

  // Submit reads the latest render, not the one it was created in.
  const latest = useRef({ data, changes, errors, onSubmit, lookup });
  latest.current = { data, changes, errors, onSubmit, lookup };
  const submitting = useRef(false);

  const submit = useCallback(async (): Promise<GridSubmitOutcome> => {
    if (submitting.current) return { status: "busy" };
    const { data: snapshot, changes: submitted, errors: blocking, onSubmit: send } = latest.current;
    if (blocking.length > 0) return { status: "blocked", errors: blocking };
    if (submitted.length === 0 || send === undefined) return { status: "unchanged" };
    const changedIds = new Set(submitted.map((change) => change.rowId));
    const changedRows = snapshot.filter((row, index) => changedIds.has(getRowId(row, index)));
    submitting.current = true;
    setIsSubmitting(true);
    try {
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
  }, [getRowId]);

  return {
    data,
    gridProps: { data, columns, getRowId, onDataChange, form: binding },
    changes,
    isDirty: changes.length > 0,
    errors,
    submit,
    isSubmitting,
    goToCell,
    reset,
  };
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
  return {
    of,
    valueOf: of(data),
    compare: (a: { rowId: string; columnId: string }, b: { rowId: string; columnId: string }) =>
      position(a) - position(b),
  };
}
