"use client";

import { resolveColumns } from "../columns/resolveColumns.js";
import { TransactionHistory } from "@niano/gridly-core";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { GridColumnDef } from "../components/types.js";
import { writeCells, type NewRow, type RowEdits } from "../data/writeCells.js";
import { rowIndexOf, rowIndexWithIds, type RowIndex } from "../data/rowIndex.js";
import { isChangedCell, isCheckedCell, readDraft, type CheckedCell, type Draft, type Lookup } from "./draft.js";
import { RowChecks, uniqueRules, type GridValidateRows } from "./rowChecks.js";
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
import { mergeLabels, type GridLabelOverrides } from "../labels.js";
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
  /** BCP 47 language tag for every column without a `locale` of its own. */
  locale?: string | undefined;
  /**
   * Checks rows against each other, for rules that `validate` and `unique` cannot express. It
   * gets every draft row, so it reads them all, each time the rows change while the draft
   * differs from the original data. Its errors block `submit`, also on rows nobody edited.
   */
  validateRows?: GridValidateRows<TData> | undefined;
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
   * `validation`: the column's own rules, `unique` and `validateRows`; `async`: its `validateAsync`;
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

const NO_CELLS: { rowId: string; columnId: string }[] = [];

interface StoredError {
  rowId: string;
  columnId: string;
  value: unknown;
  message: string;
  source: GridCellError["source"];
}

type CellMap<T> = Map<string, Map<string, T>>;

/** What each cell has, by row and then column. */
function cellMap<C extends { rowId: string; columnId: string }, T>(
  cells: readonly C[],
  value: (cell: C) => T,
): CellMap<T> {
  const map: CellMap<T> = new Map();
  for (const cell of cells) {
    let row = map.get(cell.rowId);
    if (row === undefined) map.set(cell.rowId, (row = new Map()));
    row.set(cell.columnId, value(cell));
  }
  return map;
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
  columns: givenColumns,
  locale,
  getRowId,
  createRow,
  pasteOverflow = "clip",
  setRowId,
  onSubmit,
  persistDraft,
  warnOnLeave = false,
  labels: labelOverrides,
  server,
  validateRows,
}: UseGridFormOptions<TData>): { form: GridForm<TData>; takeRows: (rows: TData[]) => void } {
  const columns = useMemo(() => resolveColumns(givenColumns, locale), [givenColumns, locale]);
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
  const rules = useMemo(() => uniqueRules(columns), [columns]);
  const options = { columns, getRowId, createRow, setRowId, onSubmit, cellLabels, validateRows };
  const latest = useRef({ ...options, rules });
  latest.current = { ...options, rules };

  const lastDraft = useRef<Draft<TData> | undefined>(undefined);
  const draft = useMemo(
    () => readDraft({ base, data, created }, columns, getRowId, cellLabels, lastDraft.current),
    [base, data, created, columns, getRowId, cellLabels],
  );
  lastDraft.current = draft;
  const { changes, checked, addedRows, deletedRows, lookup, syncErrors } = draft;
  const rendered = useRef({ state, columns, getRowId, draft });
  rendered.current = { state, columns, getRowId, draft };
  /** The draft of the state right now; read again only when it was not rendered yet. */
  const currentDraft = useCallback((): Draft<TData> => {
    const { columns, getRowId, cellLabels } = latest.current;
    const seen = rendered.current;
    return seen.state === store.current
      ? seen.draft
      : readDraft(store.current, columns, getRowId, cellLabels, seen.draft);
  }, []);

  const [rowChecks] = useState(() => new RowChecks<TData>());
  /** The errors of `unique` and `validateRows`, for a draft. */
  const checkRows = useCallback(
    (draft: Draft<TData>) => {
      const { columns, rules, getRowId, cellLabels, validateRows } = latest.current;
      const { duplicate } = cellLabels;
      return rowChecks.read({ draft, columns, rules, getRowId, duplicate, validateRows });
    },
    [rowChecks],
  );
  const crossErrors = checkRows(draft);
  const ruleErrors = useMemo(
    () => mergeErrors(syncErrors, crossErrors, lookup),
    [syncErrors, crossErrors, lookup],
  );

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
      const all = collectErrors(draft, ruleErrors, checks, stored);
      const waiting = new Set<string>();
      for (const cell of checked) {
        if (cell.untouched === true && !submittedNew.has(cell.rowId)) {
          waiting.add(cellKey(cell.rowId, cell.columnId));
        }
      }
      // Nobody had the chance to fill in a new row yet, so its empty cells are no mistakes.
      if (waiting.size === 0) return all;
      // A value that another row has is a mistake also in a row nobody filled in.
      for (const error of crossErrors) waiting.delete(cellKey(error.rowId, error.columnId));
      return all.filter(
        (error) => error.source === "server" || !waiting.has(cellKey(error.rowId, error.columnId)),
      );
    },
    // A settled check changes `checks` in place.
    [draft, checked, ruleErrors, crossErrors, checks, stored, lookup, submittedNew, checkVersion],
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
    return asyncNeeds(current.checked, current.syncErrors, columns, current.lookup, checks);
  }, [columns, currentDraft, checks]);
  useEffect(() => {
    checks.run(needs());
  }, [checks, needs, checked, syncErrors]);

  const pendingCells = useMemo(
    () =>
      checks.busy
        ? checked
            .filter((cell) => checks.isPending(cell.rowId, cell.columnId, cell.next))
            .map(({ rowId, columnId }) => ({ rowId, columnId }))
        : NO_CELLS,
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

  /** The row index of the draft right now, also when it is not rendered yet. */
  const dataIndex = useCallback(
    (): RowIndex<TData> => rowIndexOf(store.current.data, latest.current.getRowId),
    [],
  );

  /** Applies one row action: next data, one undo step, and the grid follows the rows. */
  const writeRows = useCallback(
    (edits: RowEdits<TData>, newRows: NewRow<TData>[] = []) => {
      const { columns, getRowId } = latest.current;
      const result = writeCells(dataIndex(), columns, [], edits);
      if (result === null) return rejected("unknown-row");
      const { nextData, transaction, ids } = result;
      // An ID taken from the row's position would now belong to another row.
      if (ids !== null) {
        for (let index = 0; index < nextData.length; index += 1) {
          if (getRowId(nextData[index]!, index) !== ids[index]) return rejected("unstable-id");
        }
        rowIndexWithIds(nextData, getRowId, ids);
      }
      update((current) => ({ data: nextData, created: withCreated(current.created, newRows) }));
      history.commit(transaction);
      historyChanged();
      const { insertedRows = [], deletedRows = [] } = transaction;
      const added = insertedRows.map((row) => row.rowId);
      const gone = deletedRows.map((row) => row.rowId);
      navigator.current?.rowsEdited({ data: nextData, added, removed: gone });
      return { status: "applied" as const, rowIds: [...added, ...gone] };
    },
    [dataIndex, update, history],
  );

  const identify = useCallback(
    (rows: { row: TData; created: TData }[]) => {
      const { getRowId } = latest.current;
      const index = dataIndex();
      const original = rowIndexOf(store.current.base, getRowId);
      // Deleted rows keep their ID: an undo or the next submit still refers to them. One pass
      // over the IDs for the ones asked about, instead of a set of all of them.
      const wanted = new Set(rows.map(({ row }, at) => getRowId(row, index.count + at)));
      const used = new Set<string>();
      const only = wanted.size === 1 ? [...wanted][0] : undefined;
      // Arrays that differ only in values have the same IDs, so one of them is enough.
      const both = original.identity === index.identity ? [index] : [original, index];
      for (const rowsOf of both) {
        for (let at = 0; at < rowsOf.count; at += 1) {
          const id = rowsOf.idAt(at);
          if (only === undefined ? wanted.has(id) : id === only) used.add(id);
        }
      }
      return identifyRows(rows, getRowId, used, index.count);
    },
    [dataIndex],
  );

  const createRows = useCallback(
    (at: { before: string } | { after: string } | undefined, count: number): GridRowsOutcome => {
      const { createRow } = latest.current;
      if (createRow === undefined) return rejected("no-create-row");
      const target = at === undefined ? undefined : "before" in at ? at.before : at.after;
      if (target !== undefined && dataIndex().indexOf(target) === -1) {
        return rejected("unknown-row");
      }
      const wanted = Math.floor(count);
      if (!(wanted >= 1)) return { status: "applied", rowIds: [] };
      const made = Array.from({ length: wanted }, () => createRow());
      const identified = identify(made.map((row) => ({ row, created: row })));
      if (!identified.ok) return rejected(identified.reason);
      return writeRows({ insert: { rows: identified.rows, at } }, identified.rows);
    },
    [identify, dataIndex, writeRows],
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
      const sources = rowsWithIds(dataIndex(), rowIds);
      const last = sources.at(-1);
      if (last === undefined) return rejected("unknown-row");
      const originals = rowIndexOf(store.current.base, getRowId);
      const made = sources.map((source) => ({ source, row: createRow() }));
      const identified = identify(made.map(({ row }) => ({ row, created: row })));
      if (!identified.ok) return rejected(identified.reason);
      const copies: NewRow<TData>[] = [];
      for (const [index, { source, row }] of made.entries()) {
        const { id } = identified.rows[index]!;
        const copy = withRowId(source.original, id, getRowId, setRowId, row);
        if (copy === null) return rejected("unstable-id");
        // The kind of a cell comes from the row the copy goes back to, as it does in that row.
        const at = originals.indexOf(source.id);
        const started =
          (at === -1 ? store.current.created.get(source.id) : originals.rowAt(at)) ??
          source.original;
        copies.push({ id, original: copy, created: started });
      }
      return writeRows({ insert: { rows: copies, at: { after: last.id } } }, copies);
    },
    [identify, dataIndex, writeRows],
  );
  const duplicateRow = useCallback((rowId: string) => duplicateRows([rowId]), [duplicateRows]);

  const deleteRows = useCallback(
    (rowIds: readonly string[]): GridRowsOutcome => {
      const remove = rowsWithIds(dataIndex(), rowIds).map((row) => row.id);
      // The caller may not know which rows are loaded, so none is left out silently.
      if (server !== undefined && remove.length < new Set(rowIds).size) {
        return rejected("unknown-row");
      }
      return remove.length === 0 ? rejected("unknown-row") : writeRows({ remove });
    },
    [dataIndex, writeRows, server !== undefined],
  );

  const canCreate = createRow !== undefined;
  const rowActions = useMemo(
    (): FormRows => ({
      current: dataIndex as unknown as () => RowIndex<unknown>,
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
    [canCreate, pasteOverflow, dataIndex, identify, update, createRows, duplicateRows, deleteRows],
  );

  const hasOriginal = useCallback(
    (rowId: string) => rowIndexOf(base, getRowId).indexOf(rowId) !== -1,
    [base, getRowId],
  );
  /** Every original ID, which only rows from a server need. */
  const hasServer = server !== undefined;
  const originalIds = useMemo(
    () => new Set(hasServer ? base.map(getRowId) : []),
    [hasServer, base, getRowId],
  );

  const bindingState = useMemo((): Omit<FormBindingState, "bar"> => {
    const fields = new Map(columns.map((column) => [column.id, column.accessorKey ?? column.id]));
    // Each made when the grid first asks: a form used without a grid needs none of them.
    // By row and column: the grid asks about every mounted cell on every render.
    let messages: CellMap<string> | undefined;
    let pending: CellMap<true> | undefined;
    return {
      originalValue: (rowId, columnId) => {
        const field = fields.get(columnId);
        const originals = rowIndexOf(base, getRowId);
        const at = originals.indexOf(rowId);
        const row = (at === -1 ? created.get(rowId) : originals.rowAt(at)) as
          Record<string, unknown> | undefined;
        return field === undefined ? undefined : row?.[field];
      },
      hasOriginal,
      isChanged: (rowId, columnId) => isChangedCell(draft, rowId, columnId),
      errorOf: (rowId, columnId) => {
        messages ??= cellMap(errors, (error) => error.message);
        return messages.get(rowId)?.get(columnId);
      },
      errorCells: errors,
      isPending: (rowId, columnId) => {
        pending ??= cellMap(pendingCells, () => true);
        return pending.get(rowId)?.has(columnId) === true;
      },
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
    draft,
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
        current,
        mergeErrors(current.syncErrors, checkRows(current), current.lookup),
        checks,
        stored,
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
  }, [
    getRowId,
    checks,
    needs,
    currentDraft,
    checkRows,
    update,
    history,
    draftSaved,
    moveTo,
    takeRows,
  ]);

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

/** The column rules' errors and those across rows, one per cell; a cell's own rule wins. */
function mergeErrors<TData>(
  own: GridCellError[],
  across: GridCellError[],
  lookup: Lookup<TData>,
): GridCellError[] {
  if (across.length === 0) return own;
  const found = new Map<string, GridCellError>();
  for (const errors of [own, across]) {
    for (const error of errors) {
      const key = cellKey(error.rowId, error.columnId);
      if (!found.has(key)) found.set(key, error);
    }
  }
  return [...found.values()].sort(lookup.compare);
}

/** Every error of the form, one per cell, in data order, then column order. */
function collectErrors<TData>(
  draft: Draft<TData>,
  syncErrors: GridCellError[],
  checks: AsyncChecks<TData>,
  stored: StoredError[],
): GridCellError[] {
  const { lookup } = draft;
  // Validation errors alone are in order already.
  if (stored.length === 0 && !checks.hasResults) return syncErrors;
  const found = new Map(syncErrors.map((error) => [cellKey(error.rowId, error.columnId), error]));
  // From the cells with a message, not from all changed cells.
  for (const [columnId, rowId, { value, message }] of checks.messages()) {
    const key = cellKey(rowId, columnId);
    if (found.has(key) || !isCheckedCell(draft, rowId, columnId)) continue;
    if (!Object.is(lookup.valueOf(rowId, columnId), value)) continue;
    found.set(key, { rowId, columnId, message: message!, source: "async" });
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

/** Changed cells that pass validation and have no result yet, per column with `validateAsync`. */
function asyncNeeds<TData>(
  changes: CheckedCell[],
  syncErrors: GridCellError[],
  columns: GridColumnDef<TData>[],
  lookup: Lookup<TData>,
  checks: AsyncChecks<TData>,
): Map<string, ColumnChecks<TData>> {
  const needs = new Map<string, ColumnChecks<TData>>();
  const checking = columns.filter((column) => column.validateAsync !== undefined);
  if (checking.length === 0) return needs;
  const invalid = new Set(syncErrors.map((error) => cellKey(error.rowId, error.columnId)));
  for (const column of checking) {
    const validate = column.validateAsync!;
    const cells = changes
      .filter((change) => change.columnId === column.id && !isAnswered(change, checks))
      .filter(
        (change) => invalid.size === 0 || !invalid.has(cellKey(change.rowId, change.columnId)),
      )
      .map((change) => ({
        rowId: change.rowId,
        row: lookup.rowOf(change.rowId) as TData,
        value: change.next,
      }));
    needs.set(column.id, { validate, cells });
  }
  return needs;
}

/**
 * Whether the cell has its result. Noted on the cell, which lives as long as its value: after a
 * large paste, every later edit would otherwise look up every pasted cell again.
 */
function isAnswered<TData>(cell: CheckedCell, checks: AsyncChecks<TData>): boolean {
  if (cell.answered === true) return true;
  const result = checks.resultOf(cell.rowId, cell.columnId, cell.next);
  // A failed check runs again, so it is not noted.
  if (result !== undefined && !result.failed) cell.answered = true;
  return result !== undefined;
}

function withoutServer(stored: StoredError[]): StoredError[] {
  return stored.filter((entry) => entry.source !== "server");
}

/** The rows with one of these IDs, in data order. */
function rowsWithIds<TData>(rows: RowIndex<TData>, rowIds: readonly string[]) {
  const wanted = new Set(rowIds);
  const found: { id: string; original: TData }[] = [];
  // One ID, as from the row menu, is compared and not looked up: a set hashes every ID it is asked.
  const only = wanted.size === 1 ? rowIds[0] : undefined;
  for (let index = 0; index < rows.count; index += 1) {
    const id = rows.idAt(index);
    if (only === undefined ? wanted.has(id) : id === only) {
      found.push({ id, original: rows.rowAt(index) });
    }
  }
  return found;
}
