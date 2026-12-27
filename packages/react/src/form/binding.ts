import type { TransactionHistory } from "@niano/gridly-core";
import type { RowIndex } from "../data/rowIndex.js";
import type { NewRow } from "../data/writeCells.js";
import type { GridRowsOutcome, IdentifiedRows } from "../rows/newRows.js";
import type { GridRestoredDraft } from "../draft/draftData.js";
import type { GridRowConflict } from "../server/useServerForm.js";
import type { GridHistoryOutcome, GridSubmitOutcome } from "./useGridForm.js";

/** Undo steps kept; the oldest are dropped. */
export const HISTORY_LIMIT = 100;

/** What a form tells the grid. Read through `readFormBinding`, never by consumers. */
export interface FormBindingState {
  /**
   * The cell's value in the original data, or in an added row the value it was
   * created with; undefined for a row the form does not know.
   */
  originalValue: (rowId: string, columnId: string) => unknown;
  /** Whether the row is in the original data: not added, and maybe deleted. */
  hasOriginal: (rowId: string) => boolean;
  /** Whether the cell differs from the original data. */
  isChanged: (rowId: string, columnId: string) => boolean;
  /** The cell's error message, or undefined when it has none. */
  errorOf: (rowId: string, columnId: string) => string | undefined;
  /** Every cell with an error, in the order of the data. */
  errorCells: readonly { rowId: string; columnId: string }[];
  /** Whether the cell's value is being checked by `validateAsync`. */
  isPending: (rowId: string, columnId: string) => boolean;
  /** The grid hands over how to go to a cell, or null when it unmounts. */
  register: (navigator: GridNavigator | null) => void;
  /** The undo history the grid records into. */
  history: () => TransactionHistory<unknown>;
  /** The grid calls it after it changes the history, so the form can render again. */
  historyChanged: () => void;
  /** Adding and deleting rows from the grid. */
  rows: FormRows;
  /** What the toolbar of the grid shows and calls. */
  bar: FormBar;
}

/** The part of `GridForm` the toolbar needs. */
export interface FormBar {
  changes: readonly { rowId: string; columnId: string; next: unknown }[];
  addedRows: readonly unknown[];
  deletedRows: readonly unknown[];
  conflicts: number;
  rowConflicts: readonly GridRowConflict<unknown>[];
  isDirty: boolean;
  isValidating: boolean;
  isSubmitting: boolean;
  canUndo: boolean;
  canRedo: boolean;
  restoredDraft: GridRestoredDraft | null;
  submit: () => Promise<GridSubmitOutcome>;
  reset: () => void;
}

/** Rows are the form's: `unknown` here, `TData` in the grid that shows them. */
export interface FormRows {
  /** The row index of the draft right now, also of one not rendered yet. */
  current: () => RowIndex<unknown>;
  /** The consumer's `createRow`; without one no rows can be added. */
  create: (() => unknown) | undefined;
  /** Whether a paste past the last row adds the missing rows. */
  pasteAdds: boolean;
  /** Gives created rows their IDs, checked against every row the form knows. */
  identify: (rows: { row: unknown; created: unknown }[]) => IdentifiedRows<unknown>;
  /** Tells the form about rows the grid added in an edit of its own. */
  added: (rows: NewRow<unknown>[]) => void;
  insert: (
    at: { before: string } | { after: string } | undefined,
    count: number,
  ) => GridRowsOutcome;
  duplicate: (rowIds: readonly string[]) => GridRowsOutcome;
  remove: (rowIds: readonly string[]) => GridRowsOutcome;
}

/** What the grid does for `form.goToCell`. */
export interface GridNavigator {
  /** False when the cell is not in the data, or its row stays hidden by a filter. */
  goToCell: (address: { rowId: string; columnId: string }) => boolean;
  /** Undoes or redoes one step, as the keyboard shortcut does. */
  stepHistory: (direction: "undo" | "redo") => GridHistoryOutcome;
  /** The form added or deleted rows; `data` is what the grid shows next. */
  rowsEdited: (edit: { data: readonly unknown[]; added: string[]; removed: string[] }) => void;
  /** Rows got new IDs. They stay the same rows: focus, selection and an open editor are kept. */
  rowsRenamed: (ids: ReadonlyMap<string, string>, data: readonly unknown[]) => void;
}

/** Key of a cell in the form's lookups. */
export function cellKey(rowId: string, columnId: string): string {
  return JSON.stringify([rowId, columnId]);
}

const internals: unique symbol = Symbol("gridly.form");

/**
 * Connects a `Grid` to the form that `useGridForm` keeps. It is created by the
 * hook and passed in `gridProps.form`; its contents are not public API.
 */
export interface GridFormBinding {
  readonly [internals]: FormBindingState;
}

export function createFormBinding(state: FormBindingState): GridFormBinding {
  return { [internals]: state };
}

export function readFormBinding(
  binding: GridFormBinding | undefined,
): FormBindingState | undefined {
  return binding?.[internals];
}
