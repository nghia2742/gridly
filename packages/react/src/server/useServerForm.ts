import { useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import type { GridColumnMeta } from "../components/types.js";
import { toCoreColumns } from "../data/writeCells.js";
import type { GridCellChange } from "../form/useGridForm.js";
import { withSavedRows } from "./savedRows.js";
import {
  createServerBinding,
  readServerBinding,
  type GridServerBinding,
  type ServerView,
} from "./types.js";

/** An edited cell whose value also changed on the server since the user saw it. */
export interface GridCellConflict extends GridCellChange {
  /** The value on the server now. `previous` is the one the edit was made on. */
  server: unknown;
}

/**
 * A row that was deleted on one side and changed on the other. The draft is kept, and a submit
 * sends it.
 */
export type GridRowConflict<TData> =
  /** You deleted the row, and its cells have other values on the server than you saw. */
  | { kind: "deleted-row-changed"; rowId: string; server: TData }
  /** You edited the row, and it is not on the server any more. */
  | { kind: "edited-row-deleted"; rowId: string };

/** Ends of a submit after which the server has the same rows as before it. */
const NOT_SAVED = ["unchanged", "busy", "blocked", "rejected", "failed"];

const NO_CONFLICTS: { cells: GridCellConflict[]; rows: never[] } = { cells: [], rows: [] };

/** A row of the draft as the server last sent it. */
interface ServerRow<TData> {
  /** Null when the server does not have it any more. */
  row: TData | null;
  /** Its place under the sort and the filters of `version`. */
  position: number;
  version: number;
}
type ServerRows<TData> = ReadonlyMap<string, ServerRow<TData>>;

/**
 * Lets a form edit rows that come from `useGridServerData`: rows that arrive go into the form
 * through `merge`, which keeps the draft. Without `server` it does nothing.
 */
export function useServerForm<
  TData,
  Args extends unknown[],
  Outcome extends { status: string; savedRowIds?: string[] },
>({
  server: binding,
  changes,
  deletedRows,
  draftRows,
  originalIds,
  columns,
  getRowId,
  merge,
  submit,
}: {
  server: GridServerBinding | undefined;
  changes: GridCellChange[];
  /** The original rows that are not in the draft any more. */
  deletedRows: TData[];
  /** The draft; another array means another draft. */
  draftRows: TData[];
  /** IDs of the original rows. */
  originalIds: ReadonlySet<string>;
  columns: readonly GridColumnMeta[];
  getRowId: (row: TData, index: number) => string;
  merge: (rows: TData[]) => void;
  submit: (...args: Args) => Promise<Outcome>;
}) {
  const server = readServerBinding(binding);
  const rows = server?.view.rows as TData[] | undefined;
  const latest = useRef({ server, submit, originalIds });
  latest.current = { server, submit, originalIds };
  /** Submits that run. What is submitted must not change under them. */
  const submitting = useRef(0);
  /** Rows loaded before the last save: older than what the form has. */
  const outdated = useRef<unknown>(null);
  /** The original rows before that save. */
  const idsBeforeSave = useRef<ReadonlySet<string>>(new Set());
  /** Remembered, because an edited row can be scrolled or filtered away. */
  const serverRows = useRef<ServerRows<TData>>(new Map());
  const [settled, submitEnded] = useReducer((count: number) => count + 1, 0);

  // Before the paint, so rows never show as missing. Runs after every edit too: once an edit is
  // undone or discarded, the cell gets the value the server has now.
  useLayoutEffect(() => {
    if (rows === undefined || submitting.current > 0 || outdated.current === rows) return;
    merge(rows);
  }, [rows, draftRows, settled, merge]);

  const [submitRows] = useState(() => async (...args: Args): Promise<Outcome> => {
    submitting.current += 1;
    // After two saves without the rows of the first, both are still to be shown.
    if (latest.current.server?.current().rows !== outdated.current) {
      idsBeforeSave.current = latest.current.originalIds;
    }
    try {
      const outcome = await latest.current.submit(...args);
      const { server } = latest.current;
      if (server !== undefined && !NOT_SAVED.includes(outcome.status)) {
        // Saved rows can have moved, come or gone, which shifts every page after them.
        outdated.current = server.current().rows;
        const kept = new Map(outcome.savedRowIds === undefined ? [] : serverRows.current);
        for (const rowId of outcome.savedRowIds ?? []) kept.delete(rowId);
        serverRows.current = kept;
        server.refresh();
      }
      return outcome;
    } finally {
      submitting.current -= 1;
      submitEnded();
    }
  });

  const view = server?.view as ServerView<TData> | undefined;
  const conflicts = useMemo(() => {
    const changedIds = new Set(changes.map((change) => change.rowId));
    const deletedIds = deletedRows.map(getRowId);
    const current = readServerRows(
      serverRows.current,
      new Set([...changedIds, ...deletedIds]),
      view === undefined || outdated.current === view.rows ? undefined : view,
    );
    serverRows.current = current;
    if (current.size === 0) return NO_CONFLICTS;
    const fields = toCoreColumns(columns).map(({ id, accessorKey, equals }) => ({
      columnId: id,
      read: (row: TData) => (row as Record<string, unknown>)[accessorKey ?? id],
      equals: equals ?? Object.is,
    }));
    const byColumn = new Map(fields.map((field) => [field.columnId, field]));
    const cells = changes.flatMap((change): GridCellConflict[] => {
      const row = current.get(change.rowId)?.row;
      const field = byColumn.get(change.columnId);
      if (row == null || field === undefined) return [];
      const value = field.read(row);
      return field.equals(value, change.previous) ? [] : [{ ...change, server: value }];
    });
    const rows: GridRowConflict<TData>[] = [...changedIds]
      .filter((rowId) => current.get(rowId)?.row === null)
      .map((rowId) => ({ kind: "edited-row-deleted", rowId }));
    for (const [index, original] of deletedRows.entries()) {
      const rowId = deletedIds[index]!;
      const row = current.get(rowId)?.row;
      if (row != null && fields.some(({ read, equals }) => !equals(read(row), read(original)))) {
        rows.push({ kind: "deleted-row-changed", rowId, server: row });
      }
    }
    return cells.length + rows.length === 0 ? NO_CONFLICTS : { cells, rows };
    // `settled`: a save makes the loaded rows outdated.
  }, [view, changes, deletedRows, columns, getRowId, settled]);

  const [placeOf] = useState(() => (rowId: string) => {
    const known = serverRows.current.get(rowId);
    const version = latest.current.server?.current().version;
    return known !== undefined && known.version === version ? known.position : undefined;
  });
  const formBinding = useMemo(() => {
    if (server === undefined) return undefined;
    const view =
      outdated.current === server.view.rows
        ? withSavedRows(server.view, idsBeforeSave.current, originalIds, draftRows.map(getRowId))
        : server.view;
    return createServerBinding({ ...server, view, placeOf });
    // `settled`: a save makes the loaded rows outdated.
  }, [server, originalIds, draftRows, getRowId, settled]);

  return {
    submit: server === undefined ? submit : submitRows,
    conflicts: conflicts.cells,
    rowConflicts: conflicts.rows as GridRowConflict<TData>[],
    /** For the form's `gridProps`: what `Grid` needs besides the rows of the form. */
    gridProps:
      server === undefined || formBinding === undefined
        ? {}
        : { ...server.viewProps, server: formBinding },
  };
}

/** What is known about the rows of the draft, with what `view` says about them now. */
function readServerRows<TData>(
  before: ServerRows<TData>,
  draftIds: ReadonlySet<string>,
  view: ServerView<TData> | undefined,
): ServerRows<TData> {
  const found = new Map([...before].filter(([rowId]) => draftIds.has(rowId)));
  if (view === undefined || draftIds.size === 0) return found;
  const missing = new Set(draftIds);
  for (const [index, rowId] of view.ids.entries()) {
    if (missing.delete(rowId)) {
      const row = view.rows[index] as TData;
      found.set(rowId, { row, position: view.positions[index]!, version: view.version });
    }
  }
  // Only when every row is here and none is filtered out, a missing one is gone.
  if (!view.filtered && view.ids.length === view.rowCount) {
    for (const rowId of missing) found.set(rowId, { row: null, position: -1, version: -1 });
  }
  return found;
}
