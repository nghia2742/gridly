import { useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import type { GridColumnMeta } from "../components/types.js";
import { toCoreColumns } from "../data/writeCells.js";
import type { GridCellChange } from "../form/useGridForm.js";
import { readServerBinding, type GridServerBinding } from "./types.js";

/** An edited cell whose value also changed on the server since the user saw it. */
export interface GridCellConflict extends GridCellChange {
  /** The value on the server now. `previous` is the one the edit was made on. */
  server: unknown;
}

/** Ends of a submit after which the server has the same rows as before it. */
const NOT_SAVED = ["unchanged", "busy", "blocked", "rejected", "failed"];

const NONE: GridCellConflict[] = [];

/**
 * Lets a form edit rows that come from `useGridServerData`: rows that arrive go into the form
 * through `merge`, which keeps the draft. Without `server` it does nothing.
 */
export function useServerForm<TData, Args extends unknown[], Outcome extends { status: string }>({
  server: binding,
  changes,
  draftRows,
  columns,
  getRowId,
  merge,
  submit,
}: {
  server: GridServerBinding | undefined;
  changes: GridCellChange[];
  /** The draft; another array means another draft. */
  draftRows: TData[];
  columns: readonly GridColumnMeta[];
  getRowId: (row: TData, index: number) => string;
  merge: (rows: TData[]) => void;
  submit: (...args: Args) => Promise<Outcome>;
}) {
  const server = readServerBinding(binding);
  const rows = server?.view.rows as TData[] | undefined;
  const latest = useRef({ server, submit });
  latest.current = { server, submit };
  /** Submits that run. What is submitted must not change under them. */
  const submitting = useRef(0);
  /** Rows loaded before the last save: older than what the form has. */
  const outdated = useRef<unknown>(null);
  const [settled, submitEnded] = useReducer((count: number) => count + 1, 0);

  // Before the paint, so rows never show as missing. Runs after every edit too: once an edit is
  // undone or discarded, the cell gets the value the server has now.
  useLayoutEffect(() => {
    if (rows === undefined || submitting.current > 0 || outdated.current === rows) return;
    merge(rows);
  }, [rows, draftRows, settled, merge]);

  const [submitRows] = useState(() => async (...args: Args): Promise<Outcome> => {
    submitting.current += 1;
    try {
      const outcome = await latest.current.submit(...args);
      const { server } = latest.current;
      if (server !== undefined && !NOT_SAVED.includes(outcome.status)) {
        // Saved rows can have moved, come or gone, which shifts every page after them.
        outdated.current = server.current().rows;
        server.refresh();
      }
      return outcome;
    } finally {
      submitting.current -= 1;
      submitEnded();
    }
  });

  const conflicts = useMemo((): GridCellConflict[] => {
    if (rows === undefined || changes.length === 0 || outdated.current === rows) return NONE;
    const changed = new Set(changes.map((change) => change.rowId));
    const current = new Map(
      rows.flatMap((row, index) => {
        const id = getRowId(row, index);
        return changed.has(id) ? [[id, row as Record<string, unknown>] as const] : [];
      }),
    );
    const cells = new Map(toCoreColumns(columns).map((column) => [column.id, column]));
    const found = changes.flatMap((change): GridCellConflict[] => {
      const row = current.get(change.rowId);
      const column = cells.get(change.columnId);
      if (row === undefined || column === undefined) return [];
      const value = row[column.accessorKey ?? column.id];
      return (column.equals ?? Object.is)(value, change.previous)
        ? []
        : [{ ...change, server: value }];
    });
    return found.length === 0 ? NONE : found;
    // `settled`: a save makes the loaded rows outdated.
  }, [rows, changes, columns, getRowId, settled]);

  return {
    submit: server === undefined ? submit : submitRows,
    conflicts,
    /** For the form's `gridProps`: what `Grid` needs besides the rows of the form. */
    gridProps:
      server === undefined || binding === undefined ? {} : { ...server.viewProps, server: binding },
  };
}
