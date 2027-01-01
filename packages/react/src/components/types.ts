import type { ReactNode } from "react";
import type { GridFilterKind } from "../filter/types.js";
import type { GridAsyncValidate } from "../form/asyncChecks.js";

/**
 * What Gridly calls on a column `schema`: the `safeParse` shape of Zod 4. Any validator that
 * returns `{ success, error?: { issues: [{ message }] } }` works; Zod itself is not imported.
 */
export interface GridColumnSchema {
  safeParse(value: unknown): {
    readonly success: boolean;
    readonly error?: { readonly issues: readonly { readonly message: string }[] } | undefined;
  };
}

/** One column sort entry in the controlled/uncontrolled sorting state. */
export interface GridSort {
  /** Stable column ID. */
  id: string;
  /** Whether the column is sorted descending. */
  desc: boolean;
}

/** Ordered list of active column sorts. */
export type GridSortingState = GridSort[];

/** One column filter entry in the controlled/uncontrolled filtering state. */
export interface GridColumnFilter {
  /** Stable column ID. */
  id: string;
  /**
   * A string keeps the rows whose value contains it, ignoring case. A `GridFilterCondition`
   * compares in another way: `{ operator: "greaterThan", value: 10 }`.
   */
  value: unknown;
}

/** Ordered list of active column filters. */
export type GridColumnFiltersState = GridColumnFilter[];

/**
 * One rectangular selection range stored by stable cell identity corners.
 *
 * `anchor` stays fixed while `focus` moves during shift-extend/drag; an
 * optional `operation` includes or excludes the range from the final
 * selection (defaults to `include`).
 */
export interface GridCellSelectionRange {
  anchorRowId: string;
  anchorColumnId: string;
  focusRowId: string;
  focusColumnId: string;
  operation?: "include" | "exclude";
}

/** Widths in pixels set by the user, keyed by column ID. Other columns keep their own width. */
export type GridColumnSizingState = Record<string, number>;

/**
 * Column IDs in display order. Columns that are not listed follow in the order
 * of `columns`. Pinned columns take their order from the pinning state instead.
 */
export type GridColumnOrderState = string[];

/** Column IDs pinned to each side, in display order from left to right. */
export interface GridColumnPinningState {
  left: string[];
  right: string[];
}

/**
 * Visibility by column ID. `false` hides a column; a column that is missing
 * or `true` is shown. At least one column always stays visible.
 */
export type GridColumnVisibilityState = Record<string, boolean>;

/** IDs of the selected rows. */
export type GridRowSelectionState = string[];

/** What `renderSelectionActions` receives. */
export interface GridRowSelectionContext {
  /** Selected rows that exist, also those a filter hides, in the order of `data`. */
  rowIds: string[];
  /** Deselects every row, for example after deleting them. */
  clear: () => void;
}

/** The page the grid shows. */
export interface GridPaginationState {
  /** 0 is the first page. */
  pageIndex: number;
  /** Rows per page. */
  pageSize: number;
}

/** What `renderPagination` receives. */
export interface GridPaginationContext extends GridPaginationState {
  pageCount: number;
  /** Rows on all pages: those the filters leave. */
  rowCount: number;
  /** Cells with an error on other pages. */
  errorCount: number;
  /** Goes to another page. With another `pageSize` alone, the first row shown stays in the page. */
  setPagination: (next: Partial<GridPaginationState>) => void;
}

/** Built-in totals. `count` counts filled cells; the others only use numbers. */
export type GridSummaryKind = "sum" | "average" | "min" | "max" | "count";

/** Ordered list of selection range operations. */
export type GridCellSelectionState = GridCellSelectionRange[];

/** Built-in cell editors. */
export type GridEditorKind =
  | "text"
  | "longtext"
  | "number"
  | "date"
  | "datetime"
  | "select"
  | "multiselect"
  | "checkbox"
  | "link"
  | "email"
  | "time"
  | "phone"
  | "duration"
  | "rating"
  | "person"
  | "file";

/** A file of a `file` cell. */
export interface GridFile {
  name: string;
  /** A web address, a path of your site such as `/files/1`, or a `blob:` address. */
  url: string;
  /** Bytes. */
  size?: number;
  /** MIME type. */
  type?: string;
}

/** Settings of a `file` column. Values are arrays of `GridFile`. */
export interface GridFileSettings {
  type: "file";
  /** Sends a file and resolves with its address. Without it, addresses are typed in. */
  upload?: (file: File) => Promise<{ url: string; name?: string }>;
  /** As on a file input, such as `"image/*,.pdf"`. */
  accept?: string;
  maxFiles?: number;
  /** Bytes per file. */
  maxSize?: number;
  /** `"thumbnail"` shows pictures instead of their names. */
  display?: "name" | "thumbnail";
}

/** One of the people a `person` column can hold. */
export interface GridPerson {
  /** What a cell holds. */
  id: string | number;
  name: string;
  /** Pasted text with this address is read as this person. */
  email?: string;
  /** Address of a picture; without one the cell shows initials. */
  avatar?: string;
}

/** Settings of a `person` column. Values are an ID, or with `multiple` an array of IDs. */
export interface GridPersonSettings {
  type: "person";
  people: readonly GridPerson[];
  multiple?: boolean;
  /** Default `"both"`: picture and name. */
  display?: "both" | "avatar" | "name";
}

/** Settings of a `duration` column. Values are numbers of seconds. */
export interface GridDurationSettings {
  type: "duration";
  /** How a value is shown, and whether `1:30` is hours and minutes or minutes and seconds. */
  format?: "h:mm" | "h:mm:ss";
  /** What a number alone, such as a pasted `90`, means. Default `"minutes"`. */
  unit?: "seconds" | "minutes" | "hours";
}

/** Settings of a `rating` column. Values are whole numbers from 0 to `max`. */
export interface GridRatingSettings {
  type: "rating";
  /** Default 5. */
  max?: number;
  /** Default `"star"`. */
  icon?: "star" | "heart" | "flag";
  /** Any CSS color. */
  color?: string;
}

/** Settings of a `time` column. Values are `HH:mm` text, on a 24 hour clock. */
export interface GridTimeSettings {
  type: "time";
  /** Show `1:30 PM` (true) or `13:30` (false). Default: as the column's `locale` does. */
  hour12?: boolean;
  /** Only every `step` minutes from `min` (or midnight) are allowed. */
  step?: number;
  /** Earliest and latest time allowed, as `HH:mm`. */
  min?: string;
  max?: string;
}

/** Settings of a `phone` column. Values are text. */
export interface GridPhoneSettings {
  type: "phone";
  /**
   * ISO 3166 code, such as `"VN"`, of numbers written without a country code. It lets a number
   * that lost its leading 0 in a spreadsheet be read again.
   */
  country?: string;
  /**
   * How a number is shown: `"national"` (default), `"international"`, or a pattern such as
   * `"#### ### ###"`, where each `#` is a digit of the national number.
   */
  format?: "national" | "international" | (string & {});
  /** What a cell holds: `"0901234567"` (default) or `"+84901234567"`. Needs `country`. */
  store?: "national" | "international";
}

/** Settings of a `text` or `longtext` column. */
export interface GridTextSettings {
  type: "text" | "longtext";
  maxLength?: number;
  /** For `text`: what typed and pasted text is turned into. */
  case?: "upper" | "lower" | "capitalize";
}

/** Settings of a `number` column. */
export interface GridNumberSettings {
  type: "number";
  /** The same as `format` on the column. */
  format?: GridNumberFormat;
  min?: number;
  max?: number;
  /** Written after the number, such as `"kg"`. */
  unit?: string;
  /** A bar from `min` (0) to `max` (100, or 1 for a percent) behind the number. */
  display?: "bar";
}

/** Settings of a `date` or `datetime` column. */
export interface GridDateSettings {
  type: "date" | "datetime";
  /** The same as `dateOrder` on the column. */
  dateOrder?: "dmy" | "mdy";
  /** Earliest and latest value allowed, written as a cell holds it. */
  min?: string;
  max?: string;
  /** `"short"` is `1/2/26`, `"long"` is `January 2, 2026`. Default `Jan 2, 2026`. */
  dateStyle?: "short" | "long";
  /** For `datetime`: a 12 or a 24 hour clock. Default: as the `locale` does. */
  hour12?: boolean;
}

/** Settings of a `checkbox` column. */
export interface GridCheckboxSettings {
  type: "checkbox";
  display?: "switch";
  /** Words shown instead of the box, and read when pasted. */
  text?: { checked: string; unchecked: string };
}

/** Settings of a `link` column. */
export interface GridLinkSettings {
  type: "link";
  /** Show only the site's name. */
  display?: "domain";
}

/** Settings of an `email` column. */
export interface GridEmailSettings {
  type: "email";
  /** The only domains allowed, such as `["acme.com"]`. */
  domains?: readonly string[];
}

/** Settings of a `select` or `multiselect` column; the same as on the column itself. */
export interface GridChoiceSettings {
  type: "select" | "multiselect";
  options?: readonly GridSelectOption[];
  searchable?: boolean;
  /** A value that is no option can be typed in and kept. It makes a `select` searchable. */
  allowNew?: boolean;
}

/** An `editor` with its settings. */
export type GridEditorSettings =
  | GridTextSettings
  | GridNumberSettings
  | GridDateSettings
  | GridCheckboxSettings
  | GridLinkSettings
  | GridEmailSettings
  | GridTimeSettings
  | GridPhoneSettings
  | GridChoiceSettings
  | GridDurationSettings
  | GridRatingSettings
  | GridPersonSettings
  | GridFileSettings;

/** How a `number` column shows and reads its numbers. The cell still holds a plain number. */
export type GridNumberFormat =
  | {
      style: "currency";
      /** ISO 4217 code, such as `"USD"`. */
      currency: string;
      /** Digits shown after the decimal separator. Default: as usual for the currency. */
      decimals?: number;
    }
  | {
      /** A plain number with the separators of the locale, such as `1.234,56`. */
      style: "decimal";
      /** Digits shown after the decimal separator. Default: up to 3. */
      decimals?: number;
    }
  | {
      /** 0.45 is shown as 45%. */
      style: "percent";
      /** Digits shown after the decimal separator. Default: up to 2. */
      decimals?: number;
    };

/**
 * One choice of a `select` column: a value, or a value with the label shown for it and the
 * `color` (any CSS color) of its tag.
 */
export type GridSelectOption =
  string | number | { value: string | number; label?: string; color?: string };

/** The options of `unique`. */
export interface GridUniqueOptions {
  /** IDs of the columns that have to match as well for two rows to be duplicates. */
  within?: readonly string[];
  /** The error message. Default: `labels.cells.duplicate`. */
  message?: string;
}

/**
 * Non-renderer column metadata shared by renderer/editor contexts and the CSV
 * helpers. Keeping this type free of `cell`/`renderEditor` avoids recursive
 * generic variance and lets typed and untyped column definitions interoperate.
 */
export interface GridColumnMeta {
  /** Stable column identifier. Required. */
  id: string;
  /** Plain object-key accessor; falls back to the column ID. */
  accessorKey?: string;
  /** Optional header text. */
  header?: ReactNode;
  /** Decorative icon before the header text; hidden from screen readers. */
  icon?: ReactNode;
  /** Name above the header. Adjacent columns with the same group share it. */
  group?: string;
  /**
   * What the totals row shows for this column: a built-in total, or a function of the rows the
   * filters leave, in display order. The row appears as soon as one shown column has a summary.
   */
  summary?: GridSummaryKind | ((rows: never) => ReactNode);
  /**
   * Cells in this column can be edited (double-click opens the editor). Default false.
   * A function decides per row: cells it returns `false` for are locked, and paste, cut,
   * clear and fill skip them.
   */
  // `any`, so that the function of a `GridColumnDef<Row>` fits and can still be called from here.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  editable?: boolean | ((row: any) => boolean);
  /** Column can be filtered from its header menu. Default false. */
  filterable?: boolean;
  /**
   * What the filter in the header menu offers. Default: by `editor` (a checklist of values for
   * `select` and `checkbox`), else by the first value in the column.
   */
  filterKind?: GridFilterKind;
  /**
   * The values the checklist of a `choice` filter offers, instead of those found in the data;
   * also makes that filter the default. Needed for a checklist when the server filters, because
   * the loaded rows do not say which values there are. A `select` offers its `options` anyway.
   */
  filterChoices?: readonly GridSelectOption[];
  /** Column can be sorted from its header. Default true. */
  sortable?: boolean;
  /** Column can be pinned from its header menu. Default true. */
  pinnable?: boolean;
  /** Column can be hidden from its header menu. Default true. */
  hideable?: boolean;
  /** Column can be resized from its header. Default true. */
  resizable?: boolean;
  /** Column can be moved by dragging its header or from its menu. Default true. */
  reorderable?: boolean;
  /** Initial width in pixels. Default 160. */
  width?: number;
  /** Smallest width in pixels. Default 60. */
  minWidth?: number;
  /** Largest width in pixels. Default unlimited. */
  maxWidth?: number;
  /**
   * Built-in editor kind; defaults to number for numeric values, text otherwise.
   * `select` edits a value from `options` in a drop-down; `multiselect` an array of them;
   * `checkbox` edits a boolean. `date` holds text as `YYYY-MM-DD` and `datetime` as
   * `YYYY-MM-DDTHH:mm`, the local time without a time zone. `longtext` is text with line
   * breaks; `link` and `email` are text that can be opened. `time` holds `HH:mm` and `phone`
   * a phone number, both as text. An object sets the kind and its settings:
   * `{ type: "phone", country: "VN" }`.
   */
  editor?: GridEditorKind | GridEditorSettings;
  /** Shows and reads the numbers of a `number` column as money or as a percentage. */
  format?: GridNumberFormat;
  /**
   * BCP 47 language tag, such as `"de-DE"`, for how a `date`, `datetime` or formatted number
   * is shown, and for the separators read in a formatted number. Default `"en-US"`: it does
   * not follow the browser, so the server and the browser render the same text.
   */
  locale?: string;
  /**
   * How a `date` or `datetime` column reads pasted text such as `01/02/2026`: day first
   * (`"dmy"`) or month first (`"mdy"`). Without it such text is an error, unless it can only
   * be read one way. `locale` does not set it.
   */
  dateOrder?: "dmy" | "mdy";
  /**
   * Opens a `select` as a list with a search field, for long lists. Default false: the
   * browser's own drop-down. A `multiselect` always has the search field.
   */
  searchable?: boolean;
  /**
   * Whether pasted and imported text of a `text` column loses the spaces and invisible
   * characters at both ends. Default true.
   */
  trim?: boolean;
  /**
   * The choices of a `select` or `multiselect` editor. A value is a string or a number; a plain string or
   * number is its own label. The cell holds the value, never the label. Ignored by the
   * other editors.
   *
   * The list starts with "No selection" when the column accepts an empty value (`""`).
   * Add an option with the value `""` to word it yourself, or reject `""` in `validate` or
   * `schema` to leave it out.
   */
  options?: readonly GridSelectOption[];
  /**
   * Optional schema overriding the default editor validation: a Zod 4 schema, or anything
   * with a compatible `safeParse`. Gridly does not import Zod; install it only if you use it.
   */
  schema?: GridColumnSchema;
  /**
   * Optional plain validator: returns an error message or null; takes precedence over schema.
   * `row` is the row with the new value in place, so a rule can compare cells. A validator that
   * declares the `row` parameter also runs again when another cell of the row changes.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  validate?: (value: unknown, row?: any) => string | null;
  /**
   * `true`: an empty cell is an error, and the header has a `*`. `false`: an empty cell is
   * always fine, also for a number. Default: what `validate`, `schema` or `editor` says.
   */
  required?: boolean;
  /**
   * No two rows of a form may have the same value in this column; `within` narrows that to rows
   * with the same values in those columns (column IDs). Every cell of a duplicate is an error
   * once one of its rows was edited or added. Empty cells do not count.
   */
  unique?: boolean | GridUniqueOptions;
}

/**
 * Typed cell renderer context passed to `GridColumnDef.cell`.
 *
 * Exposes only row/column identity, the raw cell value, and focus/selection
 * flags; no internal stores or table instances are handed to consumers.
 */
export interface GridCellContext<TData = unknown> {
  /** Raw cell value from the row data. */
  value: unknown;
  /** Typed row data for the current row. */
  row: TData;
  /** Stable row ID. */
  rowId: string;
  /** Stable column ID. */
  columnId: string;
  /** Column metadata for the cell being rendered. */
  column: GridColumnMeta;
  /** Whether this cell is the active/focused cell. */
  isActive: boolean;
  /** Whether this cell is selected. */
  isSelected: boolean;
}

/** Custom cell content renderer. Returned nodes render inside Gridly's `<td>`. */
export type GridCellRenderer<TData = unknown> = (context: GridCellContext<TData>) => ReactNode;

/**
 * Typed editor context passed to `GridColumnDef.renderEditor`.
 *
 * `commit` validates the proposed value before committing through the same
 * immutable `onDataChange` boundary as the built-in editors. Invalid values
 * keep the editor open, expose `error`, and do not call `onDataChange`.
 */
export interface GridEditorContext<TData = unknown> {
  /** Original cell value when the editor opened. */
  value: unknown;
  /** Typed row data for the current row. */
  row: TData;
  /** Stable row ID. */
  rowId: string;
  /** Stable column ID. */
  columnId: string;
  /** Column metadata for the cell being edited. */
  column: GridColumnMeta;
  /** Current validation error message, or null when valid. */
  error: string | null;
  /** Validate and commit a proposed value; valid values close the editor. */
  commit: (value: unknown) => void;
  /** Close the editor without committing. */
  cancel: () => void;
}

/** Custom cell editor renderer for `editable` columns. */
export type GridEditorRenderer<TData = unknown> = (context: GridEditorContext<TData>) => ReactNode;

/**
 * `(value, row) => string | null`, which can also be called with the value alone, as before it
 * got a row. The first signature is for such calls; its `never[]` lets a function that takes the
 * row fit it.
 */
export interface GridValidate<TData = unknown> {
  (value: unknown, ...rest: never[]): string | null;
  (value: unknown, row: TData): string | null;
}

/**
 * Typed column adapter for the Grid component.
 *
 * The column ID names the field
 * when `accessorKey` is absent. Custom
 * cell renderers and editors are provided with `cell` and `renderEditor`.
 */
export interface GridColumnDef<TData = unknown> extends GridColumnMeta {
  editable?: boolean | ((row: TData) => boolean);
  validate?: GridValidate<TData>;
  summary?: GridSummaryKind | ((rows: TData[]) => ReactNode);
  /** Optional custom cell content renderer; defaults to rendering the raw value. */
  cell?: GridCellRenderer<TData>;
  /** Optional custom editor renderer; takes precedence over the built-in editor. */
  renderEditor?: GridEditorRenderer<TData>;
  /**
   * Checks changed values asynchronously in a `useGridForm` form, such as on a
   * server. Receives every changed cell of the column that passes the other
   * validation at once, and returns one message, or null, per cell.
   */
  validateAsync?: GridAsyncValidate<TData>;
}
