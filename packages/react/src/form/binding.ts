import type { TransactionHistory } from "@niano/gridly-core";
import type { GridHistoryOutcome } from "./useGridForm.js";

/** Undo steps kept; the oldest are dropped. */
export const HISTORY_LIMIT = 100;

/** What a form tells the grid. Read through `readFormBinding`, never by consumers. */
export interface FormBindingState {
  /** The cell's value in the original data; undefined for a row the form does not know. */
  originalValue: (rowId: string, columnId: string) => unknown;
  /** Whether the cell differs from the original data. */
  isChanged: (rowId: string, columnId: string) => boolean;
  /** The cell's error message, or undefined when it has none. */
  errorOf: (rowId: string, columnId: string) => string | undefined;
  /** Whether the cell's value is being checked by `validateAsync`. */
  isPending: (rowId: string, columnId: string) => boolean;
  /** The grid hands over how to go to a cell, or null when it unmounts. */
  register: (navigator: GridNavigator | null) => void;
  /** The undo history the grid records into. */
  history: () => TransactionHistory<unknown>;
  /** The grid calls it after it changes the history, so the form can render again. */
  historyChanged: () => void;
}

/** What the grid does for `form.goToCell`. */
export interface GridNavigator {
  /** False when the cell is not in the data, or its row stays hidden by a filter. */
  goToCell: (address: { rowId: string; columnId: string }) => boolean;
  /** Undoes or redoes one step, as the keyboard shortcut does. */
  stepHistory: (direction: "undo" | "redo") => GridHistoryOutcome;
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
