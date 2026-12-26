"use client";

import { diffRows, TransactionHistory } from "@niano/gridly-core";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { GridColumnDef } from "../components/types.js";
import {
  toCoreColumns,
  writeCells,
  type NewRow,
  type RowEdits,
  type SourceRow,
} from "../data/writeCells.js";
import { prepareCellValue } from "../editing/cellValue.js";
import {
  cellKey,
  createFormBinding,
  HISTORY_LIMIT,
  type FormBar,
  type FormBindingState,
  type FormRows,
  type GridFormBinding,
  type GridNavigator,
} from "./binding.js";
import { discardStep } from "./discardStep.js";
import { cellTypeOf } from "../cellTypes/index.js";
import { mergeLabels, type GridLabelOverrides, type GridLabels } from "../labels.js";
import { AsyncChecks, type ColumnChecks } from "./asyncChecks.js";
import {
  identifyRows,
  withRowId,
  type GridRowsOutcome,
  type GridRowsRejectReason,
} from "../rows/newRows.js";
import type { GridRestoredDraft } from "../draft/draftData.js";
import type { GridDraftOptions } from "../draft/draftStore.js";
import { useLeaveWarning } from "../draft/useLeaveWarning.js";
import { useStoredDraft, type DraftOwner } from "../draft/useStoredDraft.js";
import {
  partlySavedRows,
  readVerdict,
  type GridRowError,
  type StoredRowError,
} from "./partialSave.js";
import type { GridServerBinding, GridServerViewProps } from "../server/types.js";
import { mergeServerRows } from "../server/mergeServerRows.js";
import {
  useServerForm,
  type GridCellConflict,
  type GridRowConflict,
} from "../server/useServerForm.js";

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
  /**
   * Required: changes are matched to rows by these IDs. To add or delete rows
   * the ID has to come from the row itself, not from `index`.
   */
  getRowId: (row: TData, index: number) => string;
  /**
   * Makes a new row, with an ID no other row has (`crypto.randomUUID()`).
   * Needed to add rows: without it only `deleteRows` works.
   */
  createRow?: (() => TData) | undefined;
  /**
   * What a paste does with rows past the last one: `"clip"` (default) drops
   * them, `"addRows"` adds rows for them with `createRow`.
   */
  pasteOverflow?: "clip" | "addRows" | undefined;
  /**
   * Returns the row with another ID; the counterpart of `getRowId`, used for
   * `ids` returned by `onSubmit` and for duplicates. Only needed when the ID is
   * not simply the value of one field.
   */
  setRowId?: ((row: TData, rowId: string) => TData) | undefined;
  /**
   * Called by `submit` with every change, once no cell has an error. Return or
   * resolve `{ errors }` to reject cells or rows, with `saved` when the other
   * rows were saved anyway, or `{ ids }` with the real IDs of added rows; throw
   * or reject to report a failure.
   */
  onSubmit?: (
    submission: GridSubmission<TData>,
  ) => void | GridSubmitResult | Promise<void | GridSubmitResult>;
  /**
   * Keeps the draft in browser storage, so that it is still there after a
   * reload; see `restoredDraft` of the form. It is stored as plain text that
   * other users of the browser can read, so leave it off for secret data.
   * Ignored together with `server`: the rows it belongs to may not be loaded.
   */
  persistDraft?: GridDraftOptions | undefined;
  /**
   * Lets the browser ask before the page is closed or reloaded with unsaved
   * changes. Default false. Not needed with `persistDraft`.
   */
  warnOnLeave?: boolean | undefined;
  /** Texts for the errors of the built-in cell types: the `cells` group. As `labels` of `Grid`. */
  labels?: GridLabelOverrides;
  /**
   * Rows that load from a server while the user scrolls: spread `formOptions` of
   * `useGridServerData` instead of setting this and `initialData` yourself.
   * Added rows then stand after the last row, wherever they are inserted, until a submit.
   */
  server?: GridServerBinding | undefined;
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

/** A cell or row `onSubmit` rejects, with the reason to show. */
export interface GridServerError {
  rowId: string;
  /** Leave it out when the whole row is refused, for example a row that cannot be deleted. */
  columnId?: string | undefined;
  message: string;
}

/** What `onSubmit` receives. */
export interface GridSubmission<TData> {
  /** The draft as submitted: every row, edited or not. */
  data: TData[];
  /** The changed cells, as in `form.changes`: none of added or deleted rows. */
  changes: GridCellChange[];
  /** The original rows with at least one change, in data order. Added rows are not in it. */
  changedRows: TData[];
  /** The rows that are not in the original data, as they are now, in data order. */
  addedRows: TData[];
  /** The rows deleted from the original data, as they were there, in their old order. */
  deletedRows: TData[];
}

/** What `onSubmit` can return. */
export interface GridSubmitResult {
  /** Cells and rows to report as errors. Without `saved`, any entry leaves the whole draft unsaved. */
  errors?: GridServerError[];
  /**
   * The rows that were saved although others were not: `"others"` for every
   * submitted row without an entry in `errors`, or their IDs as submitted.
   * They become original data; the rest stays as changes. A row is saved whole
   * or not at all: one with an entry in `errors` never counts as saved.
   */
  saved?: "others" | readonly string[];
  /**
   * The real ID of each added row, by the ID it was created with. After a
   * successful submit the rows get these IDs; after a partial one, the saved rows.
   */
  ids?: Record<string, string>;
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
  /** `onSubmit` returned errors; the draft is kept. `rowErrors` is only there when whole rows were refused. */
  | { status: "rejected"; errors: GridCellError[]; rowErrors?: GridRowError[] }
  /**
   * Some rows are saved and now original data; the others are still changes.
   * `savedRowIds` has the IDs the rows have now, also of deleted rows.
   */
  | {
      status: "partial";
      savedRowIds: string[];
      unsavedRowIds: string[];
      errors: GridCellError[];
      rowErrors: GridRowError[];
    }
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
export interface GridFormGridProps<TData> extends Partial<GridServerViewProps> {
  data: TData[];
  columns: GridColumnDef<TData>[];
  getRowId: (row: TData, index: number) => string;
  onDataChange: (nextData: TData[]) => void;
  /** Makes the grid keep invalid edits and report them as errors. */
  form: GridFormBinding;
  /** With rows from a server, what the grid needs to load them. */
  server?: GridServerBinding;
}

export interface GridForm<TData> {
  /**
   * The draft: the original rows with every edit applied. With rows from a server: the loaded
   * rows, and every row with a change.
   */
  data: TData[];
  gridProps: GridFormGridProps<TData>;
  /**
   * Cells that differ from the original data, in row order, then column order.
   * Cells of added and deleted rows are not in it.
   */
  changes: GridCellChange[];
  /** Rows that are not in the original data, in data order. */
  addedRows: TData[];
  /** Original rows that are not in the draft any more, as they were. */
  deletedRows: TData[];
  /**
   * With rows from a server: changed cells for which the server had another value than the user
   * saw when it last sent the row. The edit is kept, and a submit sends it. Otherwise empty.
   */
  conflicts: GridCellConflict[];
  /**
   * With rows from a server: rows deleted here that changed on the server, and rows edited here
   * that were deleted there. The latter is only known while every row is loaded and no filter or
   * `queryKey` is set.
   */
  rowConflicts: GridRowConflict<TData>[];
  /** Whether any cell differs from the original data, or any row was added or deleted. */
  isDirty: boolean;
  /**
   * Cells whose value fails validation, and cells `onSubmit` rejected while
   * they keep the rejected value. In data order, then column order.
   * A cell of an added row that still has its value from `createRow` is only
   * listed after a `submit`; it does block that submit.
   */
  errors: GridCellError[];
  /**
   * Rows `onSubmit` rejected as a whole, until the row is edited, a deletion is
   * undone, or the next answer. They do not block `submit`: only the server
   * knows whether it would take the row now.
   */
  rowErrors: GridRowError[];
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
   * Adds rows made by `createRow` at the end. Default one row. Like the other
   * row actions it is one undo step, and works without a grid on the page.
   */
  addRows: (count?: number) => GridRowsOutcome;
  /** Adds a row made by `createRow` directly before or after a row of the data. */
  insertRow: (at: { before: string } | { after: string }) => GridRowsOutcome;
  /** Adds a copy of a row after it. Its ID comes from `createRow`, everything else from the row. */
  duplicateRow: (rowId: string) => GridRowsOutcome;
  /** Deletes rows. Does not need `createRow`. IDs that are not in the data are left out. */
  deleteRows: (rowIds: readonly string[]) => GridRowsOutcome;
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
  /**
   * Drops the draft, also a stored one; without `nextData`, one `undo` brings it back.
   * With `nextData`, also makes those rows
   * the new original data. While a submit runs, what it sent can still be saved:
   * those rows are then the original data, and the rest of the draft stays dropped.
   */
  reset: (nextData?: TData[]) => void;
  /**
   * With `persistDraft`: what was restored after a reload, and what could not
   * be because the original data changed. Also there when a new `data` array of
   * `Grid` made an unsaved change impossible to keep. Null before that happens (a
   * draft is restored after the first render), and again after `reset` or once
   * something is saved.
   */
  restoredDraft: GridRestoredDraft | null;
}

interface FormState<TData> {
  base: TData[];
  data: TData[];
  /** Errors that hold while the cell keeps `value`. */
  stored: StoredError[];
  rowErrors: StoredRowError[];
  /**
   * Rows that are not in `base` as they started out, by ID: created, or
   * deleted by a submit that an undo can still take back. Their values say
   * which kind a cell is. Entries outlive their row, because a redo returns it.
   */
  created: ReadonlyMap<string, TData>;
  /** Added rows a submit has looked at: from then on their untouched cells show errors too. */
  submittedNew: ReadonlySet<string>;
}

const NO_ROWS: ReadonlySet<string> = new Set();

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
export function useGridForm<TData>(options: UseGridFormOptions<TData>): GridForm<TData> {
  return useFormEngine(options).form;
}

/** `useGridForm` with what only `Grid` needs: `takeRows` hands over a new `data` array. */
export function useFormEngine<TData>({
  initialData,
  columns,
  getRowId,
  createRow,
  pasteOverflow = "clip",
  setRowId,
  onSubmit,
  persistDraft,
  warnOnLeave = false,
  labels: labelOverrides,
  server,
}: UseGridFormOptions<TData>): { form: GridForm<TData>; takeRows: (rows: TData[]) => void } {
  const cellLabels = useMemo(() => mergeLabels(labelOverrides).cells, [labelOverrides]);
  const [state, setState] = useState<FormState<TData>>(() => ({
    base: initialData,
    data: initialData,
    stored: [],
    rowErrors: [],
    created: new Map(),
    submittedNew: NO_ROWS,
  }));
  const { base, data, stored, created, submittedNew } = state;
  // The state after every update so far, also those not rendered yet: two calls
  // of `addRows` in one event have to build on each other.
  const store = useRef(state);
  const update = useCallback((change: (current: FormState<TData>) => Partial<FormState<TData>>) => {
    store.current = { ...store.current, ...change(store.current) };
    setState(store.current);
  }, []);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onDataChange = useCallback(
    (nextData: TData[]) => update(() => ({ data: nextData })),
    [update],
  );

  // The grid records into this history; the form keeps it so buttons can read it.
  const [history] = useState(() => new TransactionHistory<unknown>({ limit: HISTORY_LIMIT }));
  const [, historyChanged] = useReducer((version: number) => version + 1, 0);

  // Submit, the checks and the row actions read the latest options, not those they were created with.
  const latest = useRef({ columns, getRowId, createRow, setRowId, onSubmit, cellLabels });
  latest.current = { columns, getRowId, createRow, setRowId, onSubmit, cellLabels };

  const draft = useMemo(
    () => readDraft({ base, data, created }, columns, getRowId, cellLabels),
    [base, data, created, columns, getRowId, cellLabels],
  );
  const { changes, checked, addedRows, deletedRows, lookup, syncErrors } = draft;
  const rendered = useRef({ state, columns, getRowId, draft });
  rendered.current = { state, columns, getRowId, draft };
  /** The draft of the state right now; read again only when it was not rendered yet. */
  const currentDraft = useCallback((): Draft<TData> => {
    const { columns, getRowId, cellLabels } = latest.current;
    const seen = rendered.current;
    return seen.state === store.current
      ? seen.draft
      : readDraft(store.current, columns, getRowId, cellLabels);
  }, []);

  const [draftOwner] = useState((): DraftOwner<TData> => ({
    rows: () => store.current,
    source: () => ({ ...store.current, ...currentDraft() }),
    view: () => latest.current,
    restore: (rows) =>
      update((current) => ({ ...rows, ...movedErrors(current, rows, latest.current) })),
  }));
  const keepsDraft = server === undefined && persistDraft !== undefined;
  const storedDraft = useStoredDraft(
    server === undefined ? persistDraft : undefined,
    state,
    draftOwner,
  );
  const {
    saved: draftSaved,
    discarded,
    isWaiting,
    hidesChanges,
    hasReport,
    hasNewKey,
    switchKey,
    moveTo,
  } = storedDraft;

  const submitting = useRef(false);
  /** `onSubmit` was called for this draft: what is left of it survives new original rows. */
  const wasSent = useRef(false);
  /** The draft was dropped while the submit that runs was sending it. */
  const wasReset = useRef(false);
  /** Original rows that came in while a submit runs. */
  const waitingRows = useRef<TData[] | null>(null);

  const startFrom = useCallback(
    (rows: TData[]) =>
      update(() => ({
        base: rows,
        data: rows,
        stored: [],
        rowErrors: [],
        submittedNew: NO_ROWS,
      })),
    [update],
  );

  /**
   * New original rows the user did not ask for, from `data` of `Grid`. During a submit they wait
   * for its end, because only then it is known which edits are saved.
   */
  const takeRows = useCallback(
    (rows: TData[], keepDraft = keepsDraft || wasSent.current || isWaiting() || hasReport()) => {
      if (submitting.current) {
        waitingRows.current = rows;
      } else if (hasNewKey()) {
        wasSent.current = false;
        for (const direction of ["undo", "redo"] as const) {
          while (history.peek(direction) !== undefined) history.discard(direction);
        }
        historyChanged();
        switchKey(() => startFrom(rows));
      } else if (keepDraft) moveTo(rows);
      else {
        startFrom(rows);
        discarded(true);
      }
    },
    [keepsDraft, isWaiting, hasReport, hasNewKey, history, switchKey, startFrom, discarded, moveTo],
  );

  const reset = useCallback(
    (nextData?: TData[]) => {
      if (nextData !== undefined && (isWaiting() || hasNewKey())) return takeRows(nextData);
      // A plain discard of changes is one undo step. Not while a submit can still save them.
      let step;
      if (nextData === undefined && !submitting.current && !hidesChanges() && !hasNewKey()) {
        const draft = currentDraft();
        if (draft.changes.length + draft.addedIds.length + draft.deletedIds.length > 0) {
          step = discardStep(store.current, draft, latest.current.getRowId);
        }
      }
      const nextBase = nextData ?? store.current.base;
      const hasNewRows = nextBase !== store.current.base;
      wasReset.current = submitting.current;
      wasSent.current = submitting.current;
      // These rows are newer.
      if (hasNewRows) waitingRows.current = null;
      startFrom(nextBase);
      discarded(hasNewRows);
      if (step !== undefined) {
        history.commit(step);
        historyChanged();
      }
    },
    [startFrom, isWaiting, hidesChanges, hasNewKey, takeRows, discarded, currentDraft, history],
  );

  const [checkVersion, checksSettled] = useReducer((version: number) => version + 1, 0);
  const [checks] = useState(() => new AsyncChecks<TData>(checksSettled));
  useEffect(() => () => checks.abortAll(), [checks]);

  const errors = useMemo(
    () => {
      const all = collectErrors(checked, syncErrors, checks, stored, lookup);
      const waiting = new Set(
        checked
          .filter((cell) => cell.untouched === true && !submittedNew.has(cell.rowId))
          .map((cell) => cellKey(cell.rowId, cell.columnId)),
      );
      // Nobody had the chance to fill in a new row yet, so its empty cells are no mistakes.
      return waiting.size === 0
        ? all
        : all.filter(
            (error) =>
              error.source === "server" || !waiting.has(cellKey(error.rowId, error.columnId)),
          );
    },
    // A settled check changes `checks` in place.
    [checked, syncErrors, checks, stored, lookup, submittedNew, checkVersion],
  );

  const rowErrors = useMemo(
    () =>
      state.rowErrors
        .filter((error) => lookup.rowOf(error.rowId) === error.row)
        .map(({ rowId, message }) => ({ rowId, message })),
    [state.rowErrors, lookup],
  );

  const needs = useCallback(() => {
    const current = currentDraft();
    return asyncNeeds(current.checked, current.syncErrors, columns, current.lookup);
  }, [columns, currentDraft]);
  useEffect(() => {
    checks.run(needs());
  }, [checks, needs, checked, syncErrors]);

  const pendingCells = useMemo(
    () =>
      checked
        .filter((cell) => checks.isPending(cell.rowId, cell.columnId, cell.next))
        .map(({ rowId, columnId }) => ({ rowId, columnId })),
    // A started or settled check changes `checks` in place.
    [checked, checks, checkVersion],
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

  /** Applies one row action: next data, one undo step, and the grid follows the rows. */
  const writeRows = useCallback(
    (rows: SourceRow<TData>[], edits: RowEdits<TData>, newRows: NewRow<TData>[] = []) => {
      const { columns, getRowId } = latest.current;
      const result = writeCells(rows, columns, [], edits);
      if (result === null) return rejected("unknown-row");
      const { nextData, transaction } = result;
      const removed = new Set(edits.remove);
      const { insertedRows = [], deletedRows = [] } = transaction;
      const nextIds = new Map([
        ...rows.filter((row) => !removed.has(row.id)).map((row) => [row.original, row.id] as const),
        ...newRows.map((row) => [row.original, row.id] as const),
      ]);
      // An ID taken from the row's position would now belong to another row.
      if (nextData.some((row, index) => getRowId(row, index) !== nextIds.get(row))) {
        return rejected("unstable-id");
      }
      update((current) => ({ data: nextData, created: withCreated(current.created, newRows) }));
      history.commit(transaction);
      historyChanged();
      const added = insertedRows.map((row) => row.rowId);
      const gone = deletedRows.map((row) => row.rowId);
      navigator.current?.rowsEdited({ data: nextData, added, removed: gone });
      return { status: "applied" as const, rowIds: [...added, ...gone] };
    },
    [update, history],
  );

  const sourceRows = useCallback(
    () =>
      store.current.data.map((row, index) => ({
        id: latest.current.getRowId(row, index),
        original: row,
      })),
    [],
  );
  const identify = useCallback((rows: { row: TData; created: TData }[]) => {
    const { getRowId } = latest.current;
    const { base, data } = store.current;
    // Deleted rows keep their ID: an undo or the next submit still refers to them.
    const used = new Set([...base.map(getRowId), ...data.map(getRowId)]);
    return identifyRows(rows, getRowId, used, data.length);
  }, []);

  const createRows = useCallback(
    (at: { before: string } | { after: string } | undefined, count: number): GridRowsOutcome => {
      const { createRow } = latest.current;
      if (createRow === undefined) return rejected("no-create-row");
      const rows = sourceRows();
      const target = at === undefined ? undefined : "before" in at ? at.before : at.after;
      if (target !== undefined && !rows.some((row) => row.id === target)) {
        return rejected("unknown-row");
      }
      const wanted = Math.floor(count);
      if (!(wanted >= 1)) return { status: "applied", rowIds: [] };
      const made = Array.from({ length: wanted }, () => createRow());
      const identified = identify(made.map((row) => ({ row, created: row })));
      if (!identified.ok) return rejected(identified.reason);
      return writeRows(rows, { insert: { rows: identified.rows, at } }, identified.rows);
    },
    [identify, sourceRows, writeRows],
  );
  const addRows = useCallback((count = 1) => createRows(undefined, count), [createRows]);
  const insertRow = useCallback(
    (at: { before: string } | { after: string }) => createRows(at, 1),
    [createRows],
  );

  /** Copies go after the last of the rows they are made from. */
  const duplicateRows = useCallback(
    (rowIds: readonly string[]): GridRowsOutcome => {
      const { createRow, getRowId, setRowId } = latest.current;
      if (createRow === undefined) return rejected("no-create-row");
      const wanted = new Set(rowIds);
      const rows = sourceRows();
      const sources = rows.filter((row) => wanted.has(row.id));
      const last = sources.at(-1);
      if (last === undefined) return rejected("unknown-row");
      const originals = new Map(
        store.current.base.map((row, index) => [getRowId(row, index), row]),
      );
      const made = sources.map((source) => ({ source, row: createRow() }));
      const identified = identify(made.map(({ row }) => ({ row, created: row })));
      if (!identified.ok) return rejected(identified.reason);
      const copies: NewRow<TData>[] = [];
      for (const [index, { source, row }] of made.entries()) {
        const { id } = identified.rows[index]!;
        const copy = withRowId(source.original, id, getRowId, setRowId, row);
        if (copy === null) return rejected("unstable-id");
        // The kind of a cell comes from the row the copy goes back to, as it does in that row.
        const started =
          originals.get(source.id) ?? store.current.created.get(source.id) ?? source.original;
        copies.push({ id, original: copy, created: started });
      }
      return writeRows(rows, { insert: { rows: copies, at: { after: last.id } } }, copies);
    },
    [identify, sourceRows, writeRows],
  );
  const duplicateRow = useCallback((rowId: string) => duplicateRows([rowId]), [duplicateRows]);

  const deleteRows = useCallback(
    (rowIds: readonly string[]): GridRowsOutcome => {
      const wanted = new Set(rowIds);
      const rows = sourceRows();
      const remove = rows.filter((row) => wanted.has(row.id)).map((row) => row.id);
      // The caller may not know which rows are loaded, so none is left out silently.
      if (server !== undefined && remove.length < wanted.size) return rejected("unknown-row");
      return remove.length === 0 ? rejected("unknown-row") : writeRows(rows, { remove });
    },
    [sourceRows, writeRows, server !== undefined],
  );

  const canCreate = createRow !== undefined;
  const rowActions = useMemo(
    (): FormRows => ({
      current: sourceRows,
      create: canCreate ? () => latest.current.createRow?.() : undefined,
      pasteAdds: canCreate && pasteOverflow === "addRows",
      identify: (rows) => identify(rows as { row: TData; created: TData }[]),
      added: (rows) =>
        update((current) => ({
          created: withCreated(current.created, rows as NewRow<TData>[]),
        })),
      insert: createRows,
      duplicate: duplicateRows,
      remove: deleteRows,
    }),
    [canCreate, pasteOverflow, sourceRows, identify, update, createRows, duplicateRows, deleteRows],
  );

  const originalIds = useMemo(() => new Set(base.map(getRowId)), [base, getRowId]);
  const hasOriginal = useCallback((rowId: string) => originalIds.has(rowId), [originalIds]);

  const bindingState = useMemo((): Omit<FormBindingState, "bar"> => {
    const rows = new Map(base.map((row, index) => [getRowId(row, index), row]));
    const fields = new Map(columns.map((column) => [column.id, column.accessorKey ?? column.id]));
    const changed = new Set(changes.map((change) => cellKey(change.rowId, change.columnId)));
    const messages = new Map(
      errors.map((error) => [cellKey(error.rowId, error.columnId), error.message]),
    );
    const pending = new Set(pendingCells.map((cell) => cellKey(cell.rowId, cell.columnId)));
    return {
      originalValue: (rowId, columnId) => {
        const field = fields.get(columnId);
        const row = (rows.get(rowId) ?? created.get(rowId)) as Record<string, unknown> | undefined;
        return field === undefined ? undefined : row?.[field];
      },
      hasOriginal,
      isChanged: (rowId, columnId) => changed.has(cellKey(rowId, columnId)),
      errorOf: (rowId, columnId) => messages.get(cellKey(rowId, columnId)),
      errorCells: errors,
      isPending: (rowId, columnId) => pending.has(cellKey(rowId, columnId)),
      register,
      history: () => history,
      historyChanged,
      rows: rowActions,
    };
  }, [
    base,
    created,
    columns,
    getRowId,
    changes,
    errors,
    pendingCells,
    register,
    history,
    rowActions,
    hasOriginal,
  ]);

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = useCallback(async (): Promise<GridSubmitOutcome> => {
    if (submitting.current) return { status: "busy" };
    submitting.current = true;
    wasReset.current = false;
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
      const current = currentDraft();
      const { data: snapshot, stored } = store.current;
      const blocking = collectErrors(
        current.checked,
        current.syncErrors,
        checks,
        stored,
        current.lookup,
      );
      if (blocking.length > 0) {
        if (current.addedIds.length > 0) {
          update((state) => ({
            submittedNew: new Set([...state.submittedNew, ...current.addedIds]),
          }));
        }
        return { status: "blocked", errors: blocking };
      }
      const { changes: submitted, addedRows, addedIds, deletedRows, deletedIds } = current;
      const send = latest.current.onSubmit;
      const total = submitted.length + addedRows.length + deletedRows.length;
      if (total === 0 || send === undefined) return { status: "unchanged" };
      const changedIds = new Set(submitted.map((change) => change.rowId));
      const changedRows = snapshot.filter((row, index) => changedIds.has(getRowId(row, index)));
      const sentBase = store.current.base;
      wasReset.current = false;
      wasSent.current = true;
      const result =
        (await send({ data: snapshot, changes: submitted, changedRows, addedRows, deletedRows })) ??
        {};
      const { cellErrors, rowErrors, saved, unsaved } = readVerdict(result, [
        ...changedIds,
        ...addedIds,
        ...deletedIds,
      ]);
      const complete = unsaved.size === 0 && cellErrors.length + rowErrors.length === 0;
      const { valueOf, rowOf } = current.lookup;
      const report = (stored: StoredError[]) => ({
        stored: [
          ...withoutServer(stored),
          ...cellErrors.map((error) => ({ ...error, value: valueOf(error.rowId, error.columnId) })),
        ],
        rowErrors: rowErrors.map((error) => ({ ...error, row: rowOf(error.rowId) })),
      });
      if (saved.size === 0 && !complete) {
        if (!wasReset.current) update((state) => report(state.stored));
        return {
          status: "rejected",
          errors: cellErrors,
          ...(rowErrors.length > 0 ? { rowErrors } : {}),
        };
      }
      const nextBase = complete
        ? snapshot
        : partlySavedRows(sentBase, snapshot, saved, latest.current.getRowId);
      const { ids, rename } = realIds(
        // `reset` gave other original rows meanwhile: nothing that was sent is in the form.
        store.current.base === sentBase ? (result.ids ?? {}) : {},
        snapshot,
        unsaved,
        [nextBase, store.current.data],
        latest.current,
      );
      // A deleted row leaves the original data, but an undo can still bring it back.
      const deletedNow = deletedRows
        .map((row, index) => ({ id: deletedIds[index]!, created: row }))
        .filter((row) => saved.has(row.id));
      const isDiscarded = wasReset.current;
      update((state) => ({
        created: withCreated(state.created, deletedNow),
        // Edits made while waiting stay changes against the submitted rows.
        ...(isDiscarded
          ? {}
          : { base: rename(nextBase), data: rename(state.data), ...report(state.stored) }),
      }));
      if (ids.size > 0) {
        history.renameRows(ids, (row) => rename([row as TData])[0]!);
        navigator.current?.rowsRenamed(ids, store.current.data);
      }
      // Not left to an effect: the form may have left the page while it was saving.
      draftSaved();
      // The draft was dropped, but what was sent is saved: that is the original data now, and
      // only edits made after the reset are changes.
      if (isDiscarded && store.current.base === sentBase) moveTo(rename(nextBase));
      if (!complete) {
        return {
          status: "partial",
          savedRowIds: [...saved].map((id) => ids.get(id) ?? id),
          unsavedRowIds: [...unsaved],
          errors: cellErrors,
          rowErrors,
        };
      }
      return { status: "submitted" };
    } catch (error) {
      return { status: "failed", error };
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
      const rows = waitingRows.current;
      waitingRows.current = null;
      if (rows !== null && mounted.current) takeRows(rows, true);
    }
  }, [getRowId, checks, needs, currentDraft, update, history, draftSaved, moveTo, takeRows]);

  const isDirty = changes.length + addedRows.length + deletedRows.length > 0;
  useEffect(() => {
    if (!isDirty && !submitting.current) wasSent.current = false;
  }, [isDirty, isSubmitting]);
  useLeaveWarning(warnOnLeave && isDirty);

  const mergeRows = useCallback(
    (rows: TData[]) => {
      const { columns, getRowId } = latest.current;
      const merged = mergeServerRows(store.current, rows, columns, getRowId);
      if (merged === null) return;
      update((state) => ({
        ...merged,
        rowErrors: movedRowErrors(state.rowErrors, state.data, merged, getRowId),
      }));
    },
    [update],
  );
  const serverForm = useServerForm({
    server,
    changes,
    deletedRows,
    draftRows: data,
    originalIds,
    columns,
    getRowId,
    merge: mergeRows,
    submit,
  });

  const canUndo = history.canUndo();
  const canRedo = history.canRedo();
  const isValidating = pendingCells.length > 0;
  const restored = storedDraft.restored;
  const { conflicts, rowConflicts } = serverForm;
  // A new object whenever something the toolbar shows changes, so that the grid follows.
  const binding = useMemo(() => {
    const bar: FormBar = {
      changes,
      addedRows,
      deletedRows,
      conflicts: conflicts.length,
      rowConflicts: rowConflicts as FormBar["rowConflicts"],
      isDirty,
      isValidating,
      isSubmitting,
      canUndo,
      canRedo,
      restoredDraft: restored,
      submit,
      reset: () => reset(),
    };
    return createFormBinding({ ...bindingState, bar });
  }, [
    bindingState,
    changes,
    addedRows,
    deletedRows,
    conflicts,
    rowConflicts,
    isDirty,
    isValidating,
    isSubmitting,
    canUndo,
    canRedo,
    restored,
    submit,
    reset,
  ]);

  const form: GridForm<TData> = {
    data,
    gridProps: { ...serverForm.gridProps, data, columns, getRowId, onDataChange, form: binding },
    changes,
    addedRows,
    deletedRows,
    isDirty,
    errors,
    rowErrors,
    conflicts: serverForm.conflicts,
    rowConflicts: serverForm.rowConflicts,
    submit: serverForm.submit,
    isSubmitting,
    pendingCells,
    isValidating,
    goToCell,
    addRows,
    insertRow,
    duplicateRow,
    deleteRows,
    undo,
    redo,
    canUndo,
    canRedo,
    reset,
    restoredDraft: storedDraft.restored,
  };
  return { form, takeRows };
}

function rejected(reason: GridRowsRejectReason): GridRowsOutcome {
  return { status: "rejected", reason };
}

/**
 * A row error holds while its row is the object it was given for. A row that takes over values of
 * the server is another object without an edit of the user, so its error moves along, unless the
 * server's values leave no edit in it.
 */
function movedRowErrors<TData>(
  errors: StoredRowError[],
  before: TData[],
  { base, data }: { base: TData[]; data: TData[] },
  getRowId: (row: TData, index: number) => string,
): StoredRowError[] {
  if (errors.length === 0) return errors;
  const byId = (rows: TData[]) => new Map(rows.map((row, index) => [getRowId(row, index), row]));
  const old = byId(before);
  const now = byId(data);
  const originals = byId(base);
  return errors.flatMap((error) => {
    const row = now.get(error.rowId);
    if (error.row === undefined || old.get(error.rowId) !== error.row) return [error];
    return row === undefined || row === originals.get(error.rowId) ? [] : [{ ...error, row }];
  });
}

/** The errors that still hold when the draft moves onto other original rows. */
function movedErrors<TData>(
  { data, stored, rowErrors }: FormState<TData>,
  next: { base: TData[]; data: TData[] },
  { getRowId }: Pick<UseGridFormOptions<TData>, "getRowId">,
): Pick<FormState<TData>, "stored" | "rowErrors"> {
  if (stored.length + rowErrors.length === 0) return { stored, rowErrors };
  const originals = new Map(next.base.map((row, index) => [getRowId(row, index), row]));
  const rows = new Map(next.data.map((row, index) => [getRowId(row, index), row]));
  /** The row is edited, added or deleted. */
  const hasChange = (rowId: string) => rows.get(rowId) !== originals.get(rowId);
  return {
    stored: stored.filter((error) => hasChange(error.rowId)),
    rowErrors: movedRowErrors(rowErrors, data, next, getRowId).filter((error) =>
      hasChange(error.rowId),
    ),
  };
}

function withCreated<TData>(
  created: ReadonlyMap<string, TData>,
  rows: readonly { id: string; created: TData }[],
): ReadonlyMap<string, TData> {
  if (rows.length === 0) return created;
  return new Map([...created, ...rows.map((row) => [row.id, row.created] as const)]);
}

/**
 * Works out the new IDs `onSubmit` returned. `rename` gives a version of the
 * rows with them; the same row object always becomes the same new one, so the
 * original data and the draft keep sharing rows.
 *
 * The rows are saved by now, so an entry that cannot be used only loses its
 * own row the new ID, with a message for the developer.
 */
function realIds<TData>(
  ids: Record<string, string>,
  submitted: TData[],
  unsaved: ReadonlySet<string>,
  known: TData[][],
  { getRowId, setRowId }: Pick<UseGridFormOptions<TData>, "getRowId" | "setRowId">,
) {
  const accepted = new Map<string, string>();
  const byId = new Map(submitted.map((row, index) => [getRowId(row, index), row]));
  const used = new Set([...byId.keys(), ...known.flatMap((rows) => rows.map(getRowId))]);
  for (const [from, to] of Object.entries(ids)) {
    const row = byId.get(from);
    if (from === to) continue;
    if (
      row === undefined ||
      unsaved.has(from) ||
      used.has(to) ||
      withRowId(row, to, getRowId, setRowId) === null
    ) {
      console.error(
        `Gridly: onSubmit returned the ID ${JSON.stringify(to)} for the row ${JSON.stringify(from)}, but ` +
          (row === undefined
            ? "that row was not submitted."
            : unsaved.has(from)
              ? "that row was not saved."
              : used.has(to)
                ? "another row has that ID."
                : "it could not be written to the row. Pass setRowId to useGridForm."),
      );
      continue;
    }
    used.add(to);
    accepted.set(from, to);
  }
  const renamed = new Map<TData, TData>();
  const rename = (rows: TData[]): TData[] => {
    if (accepted.size === 0) return rows;
    return rows.map((row, index) => {
      const to = accepted.get(getRowId(row, index));
      if (to === undefined) return row;
      const next = renamed.get(row) ?? withRowId(row, to, getRowId, setRowId) ?? row;
      renamed.set(row, next);
      return next;
    });
  };
  return { ids: accepted as ReadonlyMap<string, string>, rename };
}

/** A cell the form validates. */
interface CheckedCell extends GridCellChange {
  /** In an added row: the value it was created with. Only the column's own rules look at it. */
  untouched?: boolean;
}

interface Draft<TData> {
  changes: GridCellChange[];
  addedRows: TData[];
  addedIds: string[];
  deletedRows: TData[];
  deletedIds: string[];
  /** The changed cells, and the cells of added rows that need a look. */
  checked: CheckedCell[];
  lookup: Lookup<TData>;
  syncErrors: GridCellError[];
}

/** Everything that follows from the original rows and the draft, by comparing them. */
function readDraft<TData>(
  { base, data, created }: Pick<FormState<TData>, "base" | "data" | "created">,
  columns: GridColumnDef<TData>[],
  getRowId: (row: TData, index: number) => string,
  labels: GridLabels["cells"],
): Draft<TData> {
  const toRows = (rows: TData[]) =>
    rows.map((row, index) => ({ id: getRowId(row, index), data: row }));
  const before = toRows(base);
  const after = base === data ? before : toRows(data);
  const changes = diffRows(before, after, toCoreColumns(columns)).map(
    ({ address, previous, next }) => ({ ...address, previous, next }),
  );
  const beforeIds = new Set(before.map((row) => row.id));
  const afterIds = new Set(after.map((row) => row.id));
  const added = after.filter((row) => !beforeIds.has(row.id));
  const deleted = before.filter((row) => !afterIds.has(row.id));
  const lookup = cellLookup(data, columns, getRowId);
  const checked: CheckedCell[] = [
    ...changes,
    ...added.flatMap(({ id, data }) => addedCells(id, data, created.get(id), columns)),
  ];
  return {
    changes,
    addedRows: added.map((row) => row.data),
    addedIds: added.map((row) => row.id),
    deletedRows: deleted.map((row) => row.data),
    deletedIds: deleted.map((row) => row.id),
    checked,
    lookup,
    syncErrors: validationErrors(checked, columns, lookup, labels),
  };
}

/** The cells of an added row that have a rule of their own or were filled in since. */
function addedCells<TData>(
  rowId: string,
  row: TData,
  created: TData | undefined,
  columns: GridColumnDef<TData>[],
): CheckedCell[] {
  return columns.flatMap((column): CheckedCell[] => {
    const field = column.accessorKey ?? column.id;
    const next = (row as Record<string, unknown>)[field];
    const previous = ((created ?? row) as Record<string, unknown>)[field];
    const untouched = Object.is(previous, next);
    if (untouched && !hasRule(column) && column.validateAsync === undefined) return [];
    return [{ rowId, columnId: column.id, previous, next, untouched }];
  });
}

function hasRule<TData>(column: GridColumnDef<TData> | undefined): boolean {
  return column?.validate !== undefined || column?.schema !== undefined;
}

/**
 * Changed cells that fail the column's own validation, and the other cells of
 * those rows whose validator reads the row: a new start date can make an
 * untouched end date wrong.
 */
function validationErrors<TData>(
  changes: CheckedCell[],
  columns: GridColumnDef<TData>[],
  lookup: Lookup<TData>,
  labels: GridLabels["cells"],
): GridCellError[] {
  const byId = new Map(columns.map((column) => [column.id, column]));
  const found: GridCellError[] = [];
  const check = (rowId: string, columnId: string, original: unknown, value: unknown) => {
    const column = byId.get(columnId);
    // Text left in a number or date cell is reported as the value it failed to be.
    const type = cellTypeOf(column, original);
    const asText = typeof value === "string" && type.textIsUnread;
    const row = lookup.rowOf(rowId);
    const parse = asText ? "paste" : undefined;
    const prepared = prepareCellValue(column, original, value, parse, row, labels);
    // Text that could be read but was not, such as "1 Feb 2026" from a custom editor, is no
    // value either, unless the cell came with it. The rule of a plain number column may accept
    // text: it always could.
    const isOwnMatter = hasRule(column) && type.valueKind === "number" && !column?.format;
    const wasRead = Object.is(prepared.value, value) || Object.is(original, value);
    const message = !prepared.ok
      ? prepared.message
      : asText && !wasRead && !isOwnMatter
        ? type.validate(value, column, labels)
        : null;
    if (message !== null) found.push({ rowId, columnId, message, source: "validation" });
  };
  for (const { rowId, columnId, previous, next, untouched } of changes) {
    // Without a rule, a cell nobody filled in is not an error: `createRow` may leave it out.
    if (untouched === true && !hasRule(byId.get(columnId))) continue;
    check(rowId, columnId, previous, next);
  }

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
    // The error of a deleted row waits for an undo.
    if (lookup.rowOf(entry.rowId) === undefined) continue;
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

/** Reads cells of the rows by ID, and orders cells as the rows and columns are. */
function cellLookup<TData>(
  data: TData[],
  columns: GridColumnDef<TData>[],
  getRowId: (row: TData, index: number) => string,
) {
  const fields = new Map(columns.map((column) => [column.id, column.accessorKey ?? column.id]));
  const columnOrder = new Map(columns.map((column, index) => [column.id, index]));
  const rowOrder = new Map(data.map((row, index) => [getRowId(row, index), index]));
  const position = (cell: { rowId: string; columnId: string }) =>
    (rowOrder.get(cell.rowId) ?? data.length) * (columns.length + 1) +
    (columnOrder.get(cell.columnId) ?? columns.length);
  const rowsById = new Map(data.map((row, index) => [getRowId(row, index), row]));
  return {
    valueOf: (rowId: string, columnId: string): unknown => {
      const field = fields.get(columnId);
      const row = rowsById.get(rowId) as Record<string, unknown> | undefined;
      return field === undefined ? undefined : row?.[field];
    },
    rowOf: (rowId: string) => rowsById.get(rowId),
    compare: (a: { rowId: string; columnId: string }, b: { rowId: string; columnId: string }) =>
      position(a) - position(b),
  };
}
