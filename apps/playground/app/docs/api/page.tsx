import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { CodeBlock } from "@/components/docs/code-block";
import { columnProps, exportedTypes, gridProps, propGuides } from "@/components/docs/api-data";
import { ApiFilter } from "@/components/docs/api-filter";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { parseClassTable } from "@/lib/api-classes";

export const metadata: Metadata = {
  title: "API reference",
  description:
    "Gridly public component props, column definitions, state types, CSV helpers and styling hooks.",
};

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

/** The anchor of a prop: `prop-data`, `column-width`. */
const anchor = (table: string, name: string) => `${table}-${name.split(" ")[0]}`;

/** A link to the row itself, and one to the guide that shows it in use. */
function RowLinks({ id, name }: { id: string; name: string }) {
  const guide = propGuides.get(name);
  return (
    <span className="api-links">
      <a href={`#${id}`} aria-label={`Link to ${name}`}>
        #
      </a>
      {guide ? (
        <Link href={guide} aria-label={`Guide for ${name}`}>
          Guide
        </Link>
      ) : null}
    </span>
  );
}

export default function ApiReferencePage() {
  // next.config.ts puts the text of docs/API.md in the build.
  const classes = parseClassTable(process.env.GRIDLY_API_DOC ?? "");
  return (
    <DocsPage
      title="API reference"
      lead="The public surface exported from @niano/gridly: the Grid component, column definitions, renderer contexts, controlled state types, CSV helpers and styling hooks."
    >
      <ApiFilter />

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
                <tr key={name} id={anchor("prop", name)}>
                  <td>
                    <code>{name}</code>
                    <RowLinks id={anchor("prop", name)} name={name} />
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
                <tr key={name} id={anchor("column", name)}>
                  <td>
                    <code>{name}</code>
                    <RowLinks id={anchor("column", name)} name={name} />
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
            <span key={name} data-filter-item>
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
              {classes.map(({ names, purpose }) => (
                <tr key={names[0]}>
                  <td>
                    {names.map((name, index) => (
                      <Fragment key={name}>
                        {index > 0 ? ", " : null}
                        <code>{name}</code>
                      </Fragment>
                    ))}
                  </td>
                  <td>
                    {purpose.split("`").map((part, index) =>
                      index % 2 === 1 ? <code key={index}>{part}</code> : part,
                    )}
                  </td>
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
