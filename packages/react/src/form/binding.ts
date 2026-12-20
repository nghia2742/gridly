/** What a form tells the grid. Read through `readFormBinding`, never by consumers. */
export interface FormBindingState {
  /** The cell's value in the original data; undefined for a row the form does not know. */
  originalValue: (rowId: string, columnId: string) => unknown;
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
