"use client";

import { diffRows } from "@gridly/core";
import { useCallback, useMemo, useState } from "react";
import type { GridColumnDef } from "../components/types.js";
import { toCoreColumns } from "../data/writeCells.js";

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

/** Props to spread on `Grid`. */
export interface GridFormGridProps<TData> {
  data: TData[];
  columns: GridColumnDef<TData>[];
  getRowId: (row: TData, index: number) => string;
  onDataChange: (nextData: TData[]) => void;
}

export interface GridForm<TData> {
  /** The draft: the original rows with every edit applied. */
  data: TData[];
  gridProps: GridFormGridProps<TData>;
  /** Cells that differ from the original data, in row order, then column order. */
  changes: GridCellChange[];
  /** Whether any cell differs from the original data. */
  isDirty: boolean;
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

  return {
    data,
    gridProps: { data, columns, getRowId, onDataChange },
    changes,
    isDirty: changes.length > 0,
    reset,
  };
}
