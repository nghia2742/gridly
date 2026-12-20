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
}

/** A changed cell whose draft value is not valid. */
export interface GridCellError {
  rowId: string;
  columnId: string;
  message: string;
}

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
  /** Changed cells whose value fails validation, in the order of `changes`. */
  errors: GridCellError[];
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
}: UseGridFormOptions<TData>): GridForm<TData> {
  const [state, setState] = useState<FormState<TData>>(() => ({
    base: initialData,
    data: initialData,
  }));
  const { base, data } = state;

  const onDataChange = useCallback((nextData: TData[]) => {
    setState((current) => ({ ...current, data: nextData }));
  }, []);

  const reset = useCallback((nextData?: TData[]) => {
    setState((current) => {
      const nextBase = nextData ?? current.base;
      return { base: nextBase, data: nextBase };
    });
  }, []);

  const changes = useMemo(() => {
    const toRows = (rows: TData[]) =>
      rows.map((row, index) => ({ id: getRowId(row, index), data: row }));
    return diffRows(toRows(base), toRows(data), toCoreColumns(columns)).map(
      ({ address, previous, next }) => ({ ...address, previous, next }),
    );
  }, [base, data, columns, getRowId]);

  const errors = useMemo(() => {
    const byId = new Map(columns.map((column) => [column.id, column]));
    const found: GridCellError[] = [];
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
      if (!prepared.ok) found.push({ ...cellOf(change), message: prepared.message });
    }
    return found;
  }, [changes, columns]);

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

  return {
    data,
    gridProps: { data, columns, getRowId, onDataChange, form: binding },
    changes,
    isDirty: changes.length > 0,
    errors,
    goToCell,
    reset,
  };
}

function cellOf({ rowId, columnId }: GridCellChange): { rowId: string; columnId: string } {
  return { rowId, columnId };
}
