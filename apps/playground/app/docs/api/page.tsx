import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";

export const metadata: Metadata = {
  title: "API reference",
  description:
    "Gridly public component props, column definitions, state types, CSV helpers and styling hooks.",
};

const gridProps = [
  ["data", "TData[]", "Consumer-owned rows; Gridly never mutates them."],
  ["columns", "GridColumnDef<TData>[]", "Typed column definitions (required)."],
  ["getRowId", "(row, index) => string", "Stable row ID (required). Selection, undo and changes follow it."],
  ["className", "string", "Appended after the semantic gridly-grid root class."],
  [
    "aria-label / aria-labelledby",
    "string",
    "Accessible name of the grid: a text, or the ID of the element that names it. Without one the grid has no name.",
  ],
  ["overscan", "number", "Rows rendered above and below the visible window. Default 5."],
  [
    "columnVirtualization",
    "boolean",
    "Mount only the columns in view and the pinned ones. Default: on from 30 shown columns.",
  ],
  [
    "columnOverscan",
    "number",
    "Columns mounted on each side of the visible ones when columns are virtualized. Default 3.",
  ],
  ["rowHeight", "number", "Estimated row height in px before measurement. Default 35."],
  [
    "height",
    "number | string",
    `Height of the scroll container: a number is px, a string any CSS length ("60vh", "100%"). Default 400.`,
  ],
  [
    "onSubmit",
    "(submission) => void | GridSubmitResult | Promise<…>",
    "Called by Save with every change, once no cell has an error. A grid with an editable column is a form; without one it is read-only.",
  ],
  ["actions", "boolean", "Show the toolbar and the error list of a grid that runs its form. Default true."],
  ["renderActions", "(form) => ReactNode", "Your own bar above the grid, in place of the toolbar."],
  [
    "toolbar",
    "boolean | readonly GridToolbarItem[]",
    "The bar above the grid. On for a grid that runs its form, else off.",
  ],
  [
    "createRow",
    "() => TData",
    "Makes a new row with an ID no other row has. Turns on adding and duplicating rows.",
  ],
  [
    "pasteOverflow",
    '"clip" | "addRows"',
    'What a paste does past the last row. Default "clip"; "addRows" needs createRow.',
  ],
  [
    "validateRows",
    "(rows, { getRowId, changedRowIds }) => { rowId, columnId, message }[]",
    "Rules over all rows. Runs after each change; its errors block Save.",
  ],
  ["setRowId", "(row, rowId) => TData", "Writes a row ID, when it is not simply one field."],
  [
    "persistDraft",
    "GridDraftOptions",
    "Keeps unsaved changes in browser storage, as plain text. Ignored with rows from a server.",
  ],
  [
    "warnOnLeave",
    "boolean",
    "The browser asks before the page is left with unsaved changes. Default false.",
  ],
  [
    "rowMenu",
    "boolean | (context: GridRowMenuContext) => GridToolbarButton[]",
    "The right-click menu, with your own items. On in an editable grid.",
  ],
  ["find", "boolean", "The find bar on Ctrl/Cmd+F. Default true."],
  ["labels", "GridLabelOverrides", "Your texts in place of the English ones."],
  [
    "selectableRows",
    "boolean",
    "A checkbox before every row. On by itself when a prop below is used.",
  ],
  [
    "rowSelection / defaultRowSelection",
    "GridRowSelectionState",
    "Controlled IDs of the selected rows or initial uncontrolled value.",
  ],
  [
    "onRowSelectionChange",
    "(next: GridRowSelectionState) => void",
    "Proposed next selected rows.",
  ],
  [
    "renderSelectionActions",
    "({ rowIds, clear }) => ReactNode",
    "Your buttons, in place of Duplicate and Delete, while rows are ticked.",
  ],
  [
    "pagination / defaultPagination",
    "GridPaginationState",
    "Controlled page or initial uncontrolled value. Either one splits the rows into pages.",
  ],
  ["onPaginationChange", "(next: GridPaginationState) => void", "Proposed next page."],
  ["pageSizeOptions", "readonly number[]", "Choices for the rows per page. Default 20, 50, 100."],
  [
    "renderPagination",
    "(pagination: GridPaginationContext) => ReactNode",
    "Your own bar in place of the one under the grid.",
  ],
  ["loading", "boolean", "Placeholder rows while there is no data, and aria-busy."],
  ["emptyState", "ReactNode", "Shown when data is empty and nothing loads."],
  [
    "manualSorting / manualFiltering",
    "boolean",
    "Your rows are already sorted or filtered; the grid only reports what the user asks for. Default false.",
  ],
  [
    "server",
    "GridServerBinding",
    "From useGridServerData().gridProps. Spread them; do not set it yourself.",
  ],
  [
    "form / onDataChange",
    "from useGridForm().gridProps",
    "Spread gridProps to run the form yourself, for a custom toolbar.",
  ],
  [
    "activeCell / defaultActiveCell",
    "CellAddress | null",
    "Controlled active cell or initial uncontrolled value.",
  ],
  ["onActiveCellChange", "(next: CellAddress | null) => void", "Proposed next active cell."],
  [
    "cellSelection / defaultCellSelection",
    "GridCellSelectionState",
    "Controlled selection ranges or initial uncontrolled value.",
  ],
  [
    "onCellSelectionChange",
    "(next: GridCellSelectionState) => void",
    "Proposed next selection state.",
  ],
  [
    "sorting / defaultSorting",
    "GridSortingState",
    "Controlled sorting or initial uncontrolled value.",
  ],
  ["onSortingChange", "(next: GridSortingState) => void", "Proposed next sorting state."],
  [
    "columnFilters / defaultColumnFilters",
    "GridColumnFiltersState",
    "Controlled filters or initial uncontrolled value.",
  ],
  [
    "onColumnFiltersChange",
    "(next: GridColumnFiltersState) => void",
    "Proposed next column filters.",
  ],
  [
    "columnSizing / defaultColumnSizing",
    "GridColumnSizingState",
    "Controlled widths of resized columns or initial uncontrolled value.",
  ],
  [
    "onColumnSizingChange",
    "(next: GridColumnSizingState) => void",
    "Proposed next widths, also during a drag.",
  ],
  [
    "columnPinning / defaultColumnPinning",
    "GridColumnPinningState",
    "Controlled pinned columns or initial uncontrolled value.",
  ],
  [
    "onColumnPinningChange",
    "(next: GridColumnPinningState) => void",
    "Proposed next pinned columns.",
  ],
  [
    "columnOrder / defaultColumnOrder",
    "GridColumnOrderState",
    "Controlled column order or initial uncontrolled value.",
  ],
  [
    "onColumnOrderChange",
    "(next: GridColumnOrderState) => void",
    "Proposed next order of all columns.",
  ],
  [
    "columnVisibility / defaultColumnVisibility",
    "GridColumnVisibilityState",
    "Controlled column visibility (false hides) or initial uncontrolled value.",
  ],
  [
    "onColumnVisibilityChange",
    "(next: GridColumnVisibilityState) => void",
    "Proposed next visibility.",
  ],
];

const columnProps = [
  ["id", "string", "Stable column identifier (required)."],
  ["accessorKey", "string", "Object-key accessor; falls back to id."],
  ["header", "ReactNode", "Header content rendered in the header cell."],
  [
    "editable",
    "boolean | (row: TData) => boolean",
    "Allow changes in this column, or only in some rows. Default false.",
  ],
  ["group", "string", "Name above the headers. Columns next to each other share it."],
  [
    "summary",
    '"sum" | "average" | "min" | "max" | "count" | (rows) => ReactNode',
    "Total at the bottom, over the rows the filters leave.",
  ],
  ["icon", "ReactNode", "Decorative icon before the header text."],
  ["filterable", "boolean", "Offer a filter in the column menu. Default false."],
  [
    "filterKind",
    '"text" | "number" | "date" | "choice"',
    "What the filter offers. Default: by the type of the column.",
  ],
  [
    "filterChoices",
    "GridSelectOption[]",
    "The values a checklist filter offers, instead of those found in the data. Needed when a server filters.",
  ],
  ["sortable", "boolean", "Allow sorting from the header and the column menu. Default true."],
  ["pinnable", "boolean", "Allow pinning from the column menu. Default true."],
  ["hideable", "boolean", "Allow hiding from the column menu. Default true."],
  ["resizable", "boolean", "Allow resizing from the header. Default true."],
  [
    "reorderable",
    "boolean",
    "Allow moving by dragging the header or from the column menu. Default true.",
  ],
  ["width", "number", "Initial width in px. Default 160."],
  ["minWidth / maxWidth", "number", "Limits for resizing in px. Default 60 and unlimited."],
  [
    "editor",
    '"text" | "longtext" | "number" | "date" | "datetime" | "select" | "multiselect" | "checkbox" | "link" | "email"',
    "Built-in cell type. When omitted, number for numeric values and text otherwise.",
  ],
  [
    "options",
    "GridSelectOption[]",
    "Choices of a select or multi-select: a string, a number, or { value, label }.",
  ],
  ["searchable", "boolean", "Opens a select as a list with a search field. Default false."],
  [
    "format",
    "GridNumberFormat",
    'Shows and reads a number as money or percent: { style: "currency", currency: "USD" }.',
  ],
  ["locale", "string", 'How dates and formatted numbers look, such as "de-DE". Default "en-US".'],
  [
    "dateOrder",
    '"dmy" | "mdy"',
    "How a pasted date such as 01/02/2026 is read. Without it, that is an error.",
  ],
  ["schema", "GridColumnSchema", "Zod schema (3.25+ or 4, or any safeParse-shaped validator) overriding default validation. Install zod yourself to use it."],
  [
    "validate",
    "(value: unknown, row: TData) => string | null",
    "Plain validator; takes precedence over schema. The row has the new value in it.",
  ],
  [
    "cell",
    "(context: GridCellContext<TData>) => ReactNode",
    "Custom cell content inside Gridly's td.",
  ],
  [
    "renderEditor",
    "(context: GridEditorContext<TData>) => ReactNode",
    "Custom editor for editable cells.",
  ],
  [
    "required",
    "boolean",
    "true: an empty cell is an error. false: it is always fine. Left out, worked out from the rules. The header shows * when empty is an error.",
  ],
  [
    "unique",
    "boolean | { within?: string[]; message?: string }",
    "No two rows with this value, or within the same values of other columns. Forms only.",
  ],
  [
    "validateAsync",
    "(cells, { signal }) => Promise<(string | null)[]>",
    "Async check of changed, otherwise valid cells, one call per column. Forms only.",
  ],
];

const stateTypesCode = `type CellAddress = { rowId: string; columnId: string };

type GridSort = { id: string; desc: boolean };
type GridSortingState = GridSort[];

// value: a string means "contains"; else a GridFilterCondition
type GridColumnFilter = { id: string; value: unknown };
type GridColumnFiltersState = GridColumnFilter[];

type GridFilterCondition =
  // contains, equals, greaterThan, before, …
  | { operator: GridFilterOperator; value: string | number }
  | { operator: "between"; from: number | string | null; to: number | string | null } // null leaves an end open
  | { operator: "anyOf"; values: (string | number | boolean | null)[] }
  | { operator: "empty" | "notEmpty" };

type GridRowSelectionState = string[]; // row IDs

type GridColumnSizingState = Record<string, number>;
type GridColumnPinningState = { left: string[]; right: string[] };
type GridColumnOrderState = string[];
type GridColumnVisibilityState = Record<string, boolean>; // false hides

type GridCellSelectionRange = {
  anchorRowId: string;
  anchorColumnId: string;
  focusRowId: string;
  focusColumnId: string;
  operation?: "include" | "exclude";
};
type GridCellSelectionState = GridCellSelectionRange[];`;

const contextCode = `interface GridCellContext<TData> {
  value: unknown;
  row: TData;
  rowId: string;
  columnId: string;
  column: GridColumnMeta;
  isActive: boolean;
  isSelected: boolean;
}

interface GridEditorContext<TData> {
  value: unknown;
  row: TData;
  rowId: string;
  columnId: string;
  column: GridColumnMeta;
  error: string | null;
  commit: (value: unknown) => void;
  cancel: () => void;
}`;

const csvCode = `exportCsv(rows, columns, {
  includeHeader?: boolean;                      // default true
  // leaves hidden columns out
  columnVisibility?: GridColumnVisibilityState;
  includeHiddenColumns?: boolean;               // default false
}) : string

importCsv(text, columns, {
  hasHeaderRow?: boolean;
  // with a header row; default "header"
  matchBy?: "header" | "position";
  // throw to reject a cell
  parsers?: Record<columnId, (text: string) => unknown>;
}) : {
  ok: boolean; // false only for a malformed document
  errors: Array<{
    row: number | null;
    message: string;
    column?: string;
  }>;
  rows: Array<Record<string, unknown>> | null;
  header: string[] | null;
  unmatched: string[]; // file headers left out
  missing: string[]; // column ids not in the file
}

csvParsers.number | csvParsers.boolean | csvParsers.isoDate`;

const formCode = `useGridForm<TData>(options: {
  initialData: TData[];
  columns: GridColumnDef<TData>[];
  getRowId: (row: TData, index: number) => string;
  onSubmit?: (submission: GridSubmission<TData>) =>
    void | GridSubmitResult | Promise<void | GridSubmitResult>;
  createRow?: () => TData;
  pasteOverflow?: "clip" | "addRows"; // default "clip"
  setRowId?: (row: TData, rowId: string) => TData;
  validateRows?: (
    rows: TData[], // the draft, without deleted rows
    context: { getRowId: (row: TData) => string; changedRowIds: ReadonlySet<string> },
  ) => Array<{ rowId: string; columnId: string; message: string }>;
  // plain text in localStorage, not for secret data
  persistDraft?: {
    key: string;
    version?: string | number;
    storage?: GridDraftStorage;
    onError?: (error: unknown) => void;
  };
  warnOnLeave?: boolean; // default false
  labels?: GridLabelOverrides;
  server?: GridServerBinding; // from useGridServerData().formOptions
}): GridForm<TData>

interface GridSubmitResult {
  // without columnId: the whole row is refused
  errors?: Array<{ rowId: string; columnId?: string; message: string }>;
  saved?: "others" | string[];  // rows that were saved anyway
  ids?: Record<string, string>; // real IDs of added rows
}

type GridSubmitOutcome =
  | { status: "submitted" | "unchanged" | "busy" }
  | { status: "blocked"; errors: GridCellError[] }
  | { status: "rejected"; errors: GridCellError[]; rowErrors?: GridRowError[] }
  | {
      status: "partial";
      savedRowIds: string[];
      unsavedRowIds: string[];
      errors: GridCellError[];
      rowErrors: GridRowError[];
    }
  | { status: "failed"; error: unknown };

interface GridForm<TData> {
  data: TData[];
  gridProps: GridFormGridProps<TData>; // spread onto <Grid />
  changes: GridCellChange[];    // { rowId, columnId, previous, next }
  addedRows: TData[];
  deletedRows: TData[];
  isDirty: boolean;
  // { status: "applied", rowIds } or { status: "rejected", reason }
  addRows: (count?: number) => GridRowsOutcome;
  insertRow: (at: { before: string } | { after: string }) => GridRowsOutcome;
  duplicateRow: (rowId: string) => GridRowsOutcome;
  deleteRows: (rowIds: string[]) => GridRowsOutcome;
  errors: GridCellError[];      // { rowId, columnId, message, source }
  rowErrors: GridRowError[];    // { rowId, message }
  conflicts: GridCellConflict[]; // cells that also changed on the server
  rowConflicts: GridRowConflict<TData>[]; // rows deleted on one side, changed on the other
  restoredDraft: GridRestoredDraft | null;
  submit: () => Promise<GridSubmitOutcome>;
  isSubmitting: boolean;
  pendingCells: CellAddress[];
  isValidating: boolean;
  goToCell: (address: CellAddress) => boolean;
  // { status: "applied" | "empty" | "conflict" | "unmounted" }
  undo: () => GridHistoryOutcome;
  redo: () => GridHistoryOutcome;
  canUndo: boolean;
  canRedo: boolean;
  reset: (nextData?: TData[]) => void;
}

<GridErrorList form={form} limit={100} className="..." />`;

const serverCode = `useGridServerData<TData>(options: {
  getRows: (request: GridServerRequest) => Promise<GridServerResult<TData>>;
  getRowId: (row: TData) => string; // unique over all rows
  pageSize?: number;                // default 100
  queryKey?: string;
  sorting?, defaultSorting?, onSortingChange?;
  columnFilters?, defaultColumnFilters?, onColumnFiltersChange?;
}): GridServerData<TData>

interface GridServerRequest {
  start: number;
  end: number; // not included
  sorting: GridSortingState;
  filters: GridColumnFiltersState;
  signal: AbortSignal;
}

interface GridServerResult<TData> {
  rows: TData[];
  rowCount: number; // rows the filters leave
  totals?: Record<string, unknown>;
}

interface GridServerData<TData> {
  gridProps: GridServerGridProps<TData>;     // spread onto <Grid />
  formOptions: GridServerFormOptions<TData>; // or into useGridForm
  rows: TData[]; // loaded so far
  rowCount: number | null;
  loading: boolean;
  error: unknown;
  sorting: GridSortingState;
  columnFilters: GridColumnFiltersState;
  retry: () => void;
  refresh: () => void;
}`;

const exportedTypes = [
  "CellAddress",
  "GridCellContext",
  "GridCellRenderer",
  "GridCellSelectionRange",
  "GridCellSelectionState",
  "GridColumnDef",
  "GridColumnFilter",
  "GridColumnFiltersState",
  "GridColumnMeta",
  "GridColumnOrderState",
  "GridColumnPinningState",
  "GridColumnSchema",
  "GridColumnSizingState",
  "GridColumnVisibilityState",
  "GridEditorContext",
  "GridEditorKind",
  "GridEditorRenderer",
  "GridSort",
  "GridSortingState",
  "CsvExportOptions",
  "CsvImportError",
  "CsvImportOptions",
  "CsvImportResult",
  "CsvParser",
  "GridAsyncCell",
  "GridAsyncValidate",
  "GridCellChange",
  "GridCellConflict",
  "GridCellError",
  "GridDraftOptions",
  "GridDraftStorage",
  "GridDroppedDraftChange",
  "GridErrorListProps",
  "GridForm",
  "GridFormBinding",
  "GridFilterChoiceValue",
  "GridFilterCondition",
  "GridFilterKind",
  "GridFilterOperator",
  "GridFormGridProps",
  "GridHistoryOutcome",
  "GridLabelOverrides",
  "GridLabels",
  "GridNumberFormat",
  "GridProps",
  "GridRestoredDraft",
  "GridRowError",
  "GridRowSelectionContext",
  "GridRowSelectionState",
  "GridRowsOutcome",
  "GridRowMenuContext",
  "GridRowsRejectReason",
  "GridSelectOption",
  "GridServerError",
  "GridServerBinding",
  "GridServerData",
  "GridServerFormOptions",
  "GridServerGridProps",
  "GridServerRequest",
  "GridServerResult",
  "GridServerViewProps",
  "GridSubmission",
  "GridSubmitOutcome",
  "GridSubmitResult",
  "GridSummaryKind",
  "GridToolbarAction",
  "GridToolbarButton",
  "GridToolbarCustom",
  "GridToolbarItem",
  "UseGridFormOptions",
  "UseGridServerDataOptions",
];

const coreExports = [
  ["applyBatch, updateCell, updateRowData, updateRowFields", "Immutable updates by row and column ID."],
  ["applyEdits", "Changes cells and adds or deletes rows in one transaction."],
  ["TransactionHistory, replayHistory", "Undo and redo of multi-cell transactions."],
  ["invertTransaction, applyTransaction", "Reverse or replay one transaction."],
  ["parseTsv, serializeTsv, parseCsv, serializeCsv", "The clipboard and CSV text formats."],
  ["rangeBounds, rangeAddresses, rangeContains", "The cells of a rectangular range."],
  ["fillTarget, fillSourceCell", "Which cells a fill covers and copies."],
  ["diffRows", "The cells that differ between two versions of the rows."],
  ["cellAddress, isSameCell, resolveRowId", "Row, column and cell identity."],
];

const classes = [
  ["gridly-grid", "Root scroll container (consumer className appended)"],
  ["gridly-table", "Table element"],
  ["gridly-header", "Table head"],
  ["gridly-header-row", "Header row"],
  ["gridly-header-cell", "Header cell"],
  ["gridly-header-sort", "Sortable header control"],
  ["gridly-sort-indicator", "Sort direction mark inside the sort button"],
  ["gridly-empty-row", "Row shown when filters match nothing"],
  ["gridly-empty-cell", "Single cell of the empty row"],
  ["gridly-filter-input", "Filter and column search input in the column menu"],
  ["gridly-header-cell-pinned", "Header cell of a pinned column"],
  ["gridly-header-content", "Row with the controls inside a header cell"],
  ["gridly-header-label", "Header text"],
  ["gridly-header-required", "The * of a column that must be filled in"],
  ["gridly-header-state", "Icon that shows a filtered column"],
  ["gridly-header-pin", "Pin icon of a pinned column; click it to unpin"],
  ["gridly-column-menu-button", "Button that opens the column menu"],
  ["gridly-column-menu", "Column menu panel"],
  ["gridly-column-menu-section", "One setting's row in the menu: pin, move or width"],
  ["gridly-column-menu-title", "Quiet text in the menu, such as the place of the column"],
  ["gridly-column-menu-controls", "Round buttons at the end of a setting row"],
  ["gridly-column-menu-value", "Place or width of the column, between two buttons"],
  ["gridly-column-menu-item", "Button in the column menu"],
  ["gridly-column-menu-field", "Filter or search input with its icon and clear button"],
  ["gridly-column-menu-group", "Rows that belong together, with a line between groups"],
  ["gridly-column-menu-header", 'Name and place of the column, or back and "Show all" above the list'],
  ["gridly-column-menu-columns", "Scrollable list of columns in the column menu"],
  ["gridly-column-menu-check", "One column's row in that list: a checkbox drawn as an eye"],
  ["gridly-resize-handle", "Drag handle on the edge of a header cell"],
  ["gridly-header-icon", "Icon before the header text (icon on the column)"],
  ["gridly-pin-shadow", "Shadow where columns scroll under a pinned one"],
  ["gridly-resize-guide", "Line over the rows while a column is resized"],
  ["gridly-drop-indicator", "Line over the rows where a dragged column would land"],
  ["gridly-resize-size", "Current width shown while a column is resized"],
  ["gridly-cell-pinned", "Data cell of a pinned column"],
  ["gridly-row", "Visible data row"],
  ["gridly-cell", "Data cell"],
  ["gridly-cell-active", "Active/focused cell modifier"],
  ["gridly-cell-selected", "Selected cell modifier"],
  ["gridly-cell-fill-target", "Cell a fill in progress would overwrite"],
  ["gridly-fill-handle", "Fill handle of the selection"],
  ["gridly-cell-editing", "Editing cell modifier"],
  ["gridly-editor-form", "Active editor wrapper"],
  ["gridly-editor-input", "Built-in editor input or select"],
  ["gridly-editor-select", "Select of a select editor"],
  ["gridly-editor-checkbox", "Checkbox of a checkbox editor"],
  ["gridly-checkbox", "Box shown for a boolean in a checkbox column"],
  ["gridly-editor-error", "Validation error inside editing cell"],
  ["gridly-clipboard-error", "Alert for a failed copy, cut, paste, fill, undo or redo"],
  ["gridly-spacer", "Virtualizer spacer for rows and columns that are not mounted"],
  ["gridly-cell-changed", "Cell whose value differs from the original in a form"],
  ["gridly-cell-invalid", "Cell with an error in a form"],
  ["gridly-cell-error", "Error message of the active invalid cell"],
  ["gridly-cell-pending", "Cell whose value validateAsync is checking"],
  ["gridly-form-button", 'The "Try again" button of rows that did not load'],
  ["gridly-error-list", "Root of GridErrorList"],
  ["gridly-error-list-summary", "Error count of GridErrorList"],
  ["gridly-error-list-items", "List of errors"],
  ["gridly-error-list-item", "Button that goes to an error's cell"],
  ["gridly-error-list-more", "Count of errors past the limit"],
  ["gridly-header-group", "Header cell with the name of a group of columns"],
  ["gridly-header-group-blank", "Header cell above a column without a group"],
  ["gridly-header-group-label", "The text of a group name"],
  ["gridly-row-selected", "Row selected with its checkbox"],
  ["gridly-select-header", "Header cell of the checkbox column"],
  ["gridly-select-cell", "Checkbox cell of a row"],
  ["gridly-select-box", "The checkbox itself"],
  ["gridly-selection-bar", "Bar with the actions for ticked rows, in a grid without a toolbar"],
  ["gridly-selection-count", "Number of ticked rows"],
  ["gridly-summary", "Totals row at the bottom"],
  ["gridly-summary-cell", "One cell of the totals row"],
  ["gridly-summary-content", "Name and value of a total"],
  ["gridly-summary-kind", 'Name of a total, such as "Sum"'],
  ["gridly-summary-value", "Value of a total"],
  ["gridly-skeleton-cell", "Placeholder cell while data loads"],
  ["gridly-skeleton", "The bar in a placeholder cell"],
  ["gridly-empty-state-content", "Wrapper of emptyState"],
  ["gridly-load-failure", 'Message with "Try again" when rows from a server did not load'],
  ["gridly-frame", "With a toolbar: the frame around the toolbar, the grid and the pager"],
  ["gridly-toolbar", "The toolbar; data-level is 0 to 3, how far it is shrunk"],
  ["gridly-toolbar-selecting", "Modifier of the toolbar while rows are ticked"],
  ["gridly-toolbar-button", "A button of the toolbar"],
  ["gridly-toolbar-save", "Modifier of the Save button"],
  ["gridly-toolbar-danger", "Modifier of the Delete button of ticked rows"],
  ["gridly-toolbar-icon", "The icon of a button"],
  ["gridly-toolbar-badge", "Number of changes on Save in a narrow toolbar"],
  ["gridly-toolbar-separator", "Line between groups of buttons"],
  ["gridly-toolbar-custom", "Wrapper of a control of your own"],
  ["gridly-toolbar-status", "Changes and the result of the last save"],
  ["gridly-toolbar-note", "Line under a narrow toolbar with the last save or a restored draft"],
  ["gridly-row-menu", "The right-click menu"],
  ["gridly-menu", "The right-click menu and the three-dot menu of the toolbar"],
  ["gridly-menu-item", "An item of such a menu"],
  ["gridly-menu-icon", "Its icon"],
  ["gridly-menu-label", "Its text"],
  ["gridly-menu-hint", "Its shortcut"],
  ["gridly-menu-danger", 'Modifier of "Delete row"'],
  ["gridly-menu-quick", "Top row of the right-click menu: cut, copy and paste"],
  ["gridly-menu-separator", "Line between groups of items"],
  ["gridly-column-filter", "The filter of a column in its menu"],
  ["gridly-column-filter-condition", "The condition of the filter, with its clear button"],
  ["gridly-column-filter-values", 'The value of the filter, or the two ends of "between"'],
  ["gridly-column-filter-choices", "The checklist of values of a filter"],
  ["gridly-sort-place", "Place of a header's column in a sort of several columns"],
  ["gridly-find-bar", "Find and replace bar at the top of the grid"],
  ["gridly-find-row", "One row of the find bar"],
  ["gridly-find-field", "A text field of the find bar"],
  ["gridly-find-status", "Match count or result in the find bar"],
  ["gridly-find-tools", "The buttons at the end of a find bar row"],
  ["gridly-find-button", "A button of the find bar"],
  ["gridly-cell-match", "Cell that matches the search"],
  ["gridly-editor-panel", "Part of an open editor that floats over the grid: a longtext field or a list of options"],
  ["gridly-editor-textarea", "The field of a longtext editor"],
  ["gridly-option", "An option of a searchable select or multi-select"],
  ["gridly-option-label", "Text of such an option"],
  ["gridly-option-empty", "Text shown when no option matches"],
  ["gridly-link-cell", "Content of a link or email cell"],
  ["gridly-link", "The address in that cell"],
  ["gridly-link-open", "Button that opens the address, in the active cell"],
];

const tokens = [
  ["--gridly-color-bg", "#ffffff"],
  ["--gridly-color-text", "#25292f"],
  ["--gridly-color-muted", "#5f646a"],
  ["--gridly-color-border", "#d9dfe6"],
  ["--gridly-color-header-bg", "#e6ecf3"],
  ["--gridly-color-header-text", "#12161b"],
  ["--gridly-color-row-hover-bg", "#edf3fb"],
  ["--gridly-color-selection-bg", "color-mix(in oklab, var(--gridly-color-active-ring) 20%, var(--gridly-color-bg))"],
  ["--gridly-color-active-bg", "color-mix(in oklab, var(--gridly-color-active-ring) 6%, var(--gridly-color-bg))"],
  ["--gridly-color-active-ring", "#2c57cd"],
  ["--gridly-color-fill-target-bg", "color-mix(in oklab, var(--gridly-color-active-ring) 11%, var(--gridly-color-bg))"],
  ["--gridly-color-fill-target-border", "var(--gridly-color-active-ring)"],
  ["--gridly-color-fill-handle", "var(--gridly-color-active-ring)"],
  ["--gridly-color-control-bg", "#ffffff"],
  ["--gridly-tag-tint", "#69707d"],
  ["--gridly-rating-fill", "#b26a00"],
  ["--gridly-color-control-border", "#b2b8bf"],
  ["--gridly-color-error", "#b71824"],
  ["--gridly-color-pin-shadow", "rgb(31 42 56 / 18%)"],
  ["--gridly-color-changed-marker", "#c8800d"],
  ["--gridly-color-match-bg", "color-mix(in oklab, #ffc400 38%, var(--gridly-color-bg))"],
  ["--gridly-color-invalid-bg", "color-mix(in oklab, var(--gridly-color-error) 8%, var(--gridly-color-bg))"],
  ["--gridly-spacing-cell-x", "0.625rem"],
  ["--gridly-spacing-cell-y", "0.375rem"],
  ["--gridly-spacing-header-gap", "0.25rem"],
  ["--gridly-border-width", "1px"],
  ["--gridly-border-style", "solid"],
  ["--gridly-border-radius", "4px"],
  ["--gridly-font-family", 'system-ui, -apple-system, "Segoe UI", sans-serif'],
  ["--gridly-font-size", "0.875rem"],
  ["--gridly-line-height", "1.4"],
  ["--gridly-focus-ring-color", "var(--gridly-color-active-ring)"],
  ["--gridly-focus-ring-width", "2px"],
  ["--gridly-focus-ring-offset", "-2px"],
  ["--gridly-focus-ring-style", "solid"],
];

export default function ApiReferencePage() {
  return (
    <DocsPage
      title="API reference"
      lead="The public surface exported from @niano/gridly: the Grid component, column definitions, renderer contexts, controlled state types, CSV helpers and styling hooks."
    >
      <DocsSection title="Grid props" id="props">
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Prop</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {gridProps.map(([name, type, description]) => (
                <tr key={name}>
                  <td>
                    <code>{name}</code>
                  </td>
                  <td>
                    <code>{type}</code>
                  </td>
                  <td>{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Rows are virtualized: only visible rows plus overscan mount in the DOM. From 30 columns
          the columns are too (see <Link href="/docs/columns">Columns</Link>). The scroll
          container is 400px high unless you pass <code>height</code>, and accepts a consumer class hook. Controlled and
          uncontrolled ownership is documented in{" "}
          <Link href="/docs/controlled-state">Controlled state</Link>.
        </p>
        <p>
          The grid is a <code>role=&quot;grid&quot;</code> table. Give it a name with{" "}
          <code>aria-label</code>, or point <code>aria-labelledby</code> at a visible heading, so a
          screen reader can tell several grids on a page apart. Gridly sets no default name.
        </p>
      </DocsSection>

      <DocsSection title="Column definition" id="columns">
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {columnProps.map(([name, type, description]) => (
                <tr key={name}>
                  <td>
                    <code>{name}</code>
                  </td>
                  <td>
                    <code>{type}</code>
                  </td>
                  <td>{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <code>GridColumnDef&lt;TData = unknown&gt;</code> extends <code>GridColumnMeta</code> with{" "}
          <code>cell</code> and <code>renderEditor</code>. Typing columns as{" "}
          <code>GridColumnDef&lt;Member&gt;[]</code> gives renderer and editor contexts a typed{" "}
          <code>row: Member</code>.
        </p>
      </DocsSection>

      <DocsSection title="Renderer and editor contexts" id="contexts">
        <CodeBlock title="context types" code={contextCode} />
        <p>
          Contexts expose only plain data and callbacks; no internal stores or private table
          instances. See <Link href="/docs/custom-cells">Custom cells</Link> for the
          lifecycle and an example.
        </p>
      </DocsSection>

      <DocsSection title="State types" id="state-types">
        <CodeBlock title="public state shapes" code={stateTypesCode} />
      </DocsSection>

      <DocsSection title="CSV helpers" id="csv">
        <CodeBlock title="exportCsv / importCsv" code={csvCode} />
        <p>
          Imported rows are keyed by column field. Cells stay strings unless the column has a
          parser, an editor or a number format. A wrong field count rejects the file; a
          cell that cannot be converted keeps its text and is listed in <code>errors</code>. See <Link href="/docs/csv">CSV import &amp; export</Link> for the dialect and
          examples.
        </p>
      </DocsSection>

      <DocsSection title="Forms" id="forms">
        <CodeBlock title="useGridForm / GridErrorList" code={formCode} />
        <p>
          See <Link href="/docs/forms">Forms and errors</Link>,{" "}
          <Link href="/docs/forms">Forms and errors</Link>,{" "}
          <Link href="/docs/saving">Saving</Link>,{" "}
          <Link href="/docs/rows">Add &amp; delete rows</Link> and{" "}
          <Link href="/docs/validation#check-a-column">Validation</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Server data" id="server-data">
        <CodeBlock title="useGridServerData" code={serverCode} />
        <p>
          See <Link href="/docs/server-data">Server data</Link> for an example and the limits.
        </p>
      </DocsSection>

      <DocsSection title="Exported types" id="exports">
        <p>The package exports these TypeScript types alongside Grid, useGridForm, useGridServerData, GridErrorList, defaultLabels and the CSV helpers:</p>
        <p>
          {exportedTypes.map((name, index) => (
            <span key={name}>
              <code>{name}</code>
              {index < exportedTypes.length - 1 ? ", " : "."}
            </span>
          ))}
        </p>
      </DocsSection>

      <DocsSection title="Core package" id="core">
        <p>
          <code>@niano/gridly-core</code> is the logic under the grid, without React or browser APIs.
          It is installed with <code>@niano/gridly</code>. You do not need it to use the grid; use it
          to work with rows on a server or in a script. The main exports:
        </p>
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Exports</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {coreExports.map(([names, purpose]) => (
                <tr key={names}>
                  <td>
                    <code>{names}</code>
                  </td>
                  <td>{purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocsSection>

      <DocsSection title="Styling" id="styling">
        <p>
          Import <code>@niano/gridly-themes/styles.css</code> once, then override semantic classes or CSS
          custom properties. Tailwind and shadcn/ui are never required;
          apps that use shadcn/ui can add{" "}
          <Link href="/docs/theming#shadcn-ui">a stylesheet that follows its tokens</Link>.
        </p>
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Class</th>
                <th>Applied to</th>
              </tr>
            </thead>
            <tbody>
              {classes.map(([name, purpose]) => (
                <tr key={name}>
                  <td>
                    <code>{name}</code>
                  </td>
                  <td>{purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Token</th>
                <th>Default</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map(([name, value]) => (
                <tr key={name}>
                  <td>
                    <code>{name}</code>
                  </td>
                  <td>
                    <code>{value}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          See <Link href="/docs/theming">Theming</Link> for an override example. These tokens are
          defined in <code>@niano/gridly-themes/styles.css</code> under <code>:where(:root)</code>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
