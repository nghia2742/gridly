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
}

/** What the grid does for `form.goToCell`. */
export interface GridNavigator {
  /** False when the cell is not in the data, or its row stays hidden by a filter. */
  goToCell: (address: { rowId: string; columnId: string }) => boolean;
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
