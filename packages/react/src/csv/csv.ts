import { parseCsv, serializeCsv } from "@niano/gridly-core";
import type { GridColumnMeta, GridColumnVisibilityState } from "../components/types.js";
import { prepareCellValue } from "../editing/cellValue.js";

/**
 * CSV import/export helpers for the Grid (GRID-020).
 *
 * Basic CSV dialect, not full Excel compatibility: no formulas, no type
 * inference beyond the column editor, no workbook semantics. See docs/API.md for the full contract.
 */

/** One actionable CSV import problem. `row` is null for document-level errors, otherwise the 1-based logical CSV row (header row counted when present). */
export interface CsvImportError {
  row: number | null;
  message: string;
  /** Id of the column whose text could not be converted; absent for structural errors. */
  column?: string;
}

/**
 * Import result: `ok` false means the document is malformed and nothing
 * should be committed (all-or-nothing, `rows` is null). Cells whose text could
 * not be converted do not reject the import: they stay as raw text in `rows`
 * and are listed in `errors` with their `column`, so a form can show them as
 * cell errors. `ok` can therefore be true with a non-empty `errors`.
 */
export interface CsvImportResult {
  ok: boolean;
  errors: CsvImportError[];
  /** Mapped rows keyed by the column field (`accessorKey` falling back to column id); null when rejected. Cells hold converted values, or the raw text when conversion is not configured or failed. */
  rows: Array<Record<string, unknown>> | null;
  /** Header cells when `hasHeaderRow` consumed them; otherwise null. */
  header: string[] | null;
}

/** Converts the text of one CSV cell to a value. Throw an `Error` to report that the text is invalid; its message is reported in `CsvImportResult.errors`. */
export type CsvParser = (text: string) => unknown;

export interface CsvImportOptions {
  /**
   * Converts the text of a column's cells, keyed by column id. Overrides the
   * default conversion. Columns without a parser stay text, except columns
   * with the `number`, `select` or `checkbox` editor, which convert like pasted text.
   */
  parsers?: Record<string, CsvParser>;
  /** First CSV row is a header row: validated against the column count and excluded from data rows. Default false. */
  hasHeaderRow?: boolean;
}

export interface CsvExportOptions {
  /** Emit a header row built from column headers (falling back to column ids). Default true. */
  includeHeader?: boolean;
  /** The grid's `columnVisibility`: columns it hides (`false`) are left out unless `includeHiddenColumns` is set. */
  columnVisibility?: GridColumnVisibilityState;
  /** Export the columns `columnVisibility` hides too. Default false. */
  includeHiddenColumns?: boolean;
}

/** Ready-made parsers for `CsvImportOptions.parsers`. Each throws on text it cannot read. */
export const csvParsers = {
  /** Finite number; blank text is invalid, as when pasting into a number cell. */
  number(text: string): number {
    const trimmed = text.trim();
    const value = Number(trimmed);
    if (trimmed === "" || !Number.isFinite(value)) throw new Error("Invalid number");
    return value;
  },
  /** `true` or `false`, case-insensitive; what `exportCsv` writes for booleans. */
  boolean(text: string): boolean {
    const lower = text.trim().toLowerCase();
    if (lower === "true") return true;
    if (lower === "false") return false;
    throw new Error("Invalid boolean");
  },
  /** ISO 8601 date (`2024-05-01`, UTC) or date-time with a `Z` or offset (`2024-05-01T10:30:00Z`); real calendar days only; what `exportCsv` writes for dates. */
  isoDate(text: string): Date {
    const trimmed = text.trim();
    const match =
      /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(
        trimmed,
      );
    const date = new Date(trimmed);
    if (match === null || Number.isNaN(date.getTime())) throw new Error("Invalid ISO date");
    // Date rolls 2024-02-31 over to March, so check the calendar day exists.
    const day = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    if (day.getUTCMonth() !== Number(match[2]) - 1 || day.getUTCDate() !== Number(match[3])) {
      throw new Error("Invalid ISO date");
    }
    return date;
  },
} satisfies Record<string, CsvParser>;

function convertCell(
  column: GridColumnMeta,
  text: string,
  parser: CsvParser | undefined,
): { ok: true; value: unknown } | { ok: false; message: string } {
  if (parser !== undefined) {
    try {
      return { ok: true, value: parser(text) };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : "Invalid value" };
    }
  }
  // Same conversion as paste; only these editors change the text.
  if (column.editor !== "number" && column.editor !== "checkbox" && column.editor !== "select") {
    return { ok: true, value: text };
  }
  const prepared = prepareCellValue(column, undefined, text, "paste");
  // A rejected value is kept and reported by the form, as with paste.
  if (!prepared.ok && prepared.reason === "parse") return { ok: false, message: prepared.message };
  return { ok: true, value: prepared.value };
}

function headerText(column: GridColumnMeta): string {
  return typeof column.header === "string" && column.header.length > 0 ? column.header : column.id;
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  if (typeof value === "object") {
    try {
      return JSON.stringify(value) ?? "";
    } catch {
      return "";
    }
  }
  return String(value);
}

/**
 * Exports rows to CSV with explicit semantics: exactly the rows passed, in
 * order, become data rows; the header row (column headers falling back to
 * column ids) is included by default. Pass the source `data` prop to export
 * source data; pass a displayed snapshot to export the currently displayed
 * rows. Cells serialize null/undefined as empty; objects as JSON; everything
 * else as String(value). Valid `Date` values are written as ISO 8601 so they read
 * back with `csvParsers.isoDate`. Fields resolve through `accessorKey` falling back to
 * the column id.
 */
export function exportCsv<TData>(
  rows: TData[],
  allColumns: readonly GridColumnMeta[],
  options?: CsvExportOptions,
): string {
  const hidden = options?.includeHiddenColumns === true ? undefined : options?.columnVisibility;
  const columns =
    hidden === undefined ? allColumns : allColumns.filter((column) => hidden[column.id] !== false);
  const includeHeader = options?.includeHeader ?? true;
  const matrix: string[][] = [];
  if (includeHeader) {
    matrix.push(columns.map((column) => headerText(column)));
  }
  for (const row of rows) {
    const record = row as Record<string, unknown>;
    matrix.push(
      columns.map((column) => {
        const field = column.accessorKey ?? column.id;
        return cellText(record[field]);
      }),
    );
  }
  return serializeCsv(matrix);
}

/**
 * Imports CSV text: parses the basic dialect, consumes an optional header row,
 * and validates every data row against the column count. Returns a preview
 * with all errors (row-indexed, actionable) instead of throwing; `ok` false
 * means no rows are committed. Cells map positionally to columns in
 * declaration order; `parsers` and the `number`, `select` and `checkbox` editors
 * convert their text, other cells stay strings.
 */
export function importCsv(
  text: string,
  columns: readonly GridColumnMeta[],
  options?: CsvImportOptions,
): CsvImportResult {
  const hasHeaderRow = options?.hasHeaderRow ?? false;
  const errors: CsvImportError[] = [];
  const matrix = parseCsv(text);

  let header: string[] | null = null;
  let dataRows: string[][];
  if (hasHeaderRow) {
    if (matrix.length === 0) {
      return {
        ok: false,
        errors: [{ row: null, message: "CSV document is empty; expected a header row" }],
        rows: null,
        header: null,
      };
    }
    header = matrix[0] ?? [];
    if (header.length !== columns.length) {
      return {
        ok: false,
        errors: [
          {
            row: 1,
            message: `Header row: expected ${columns.length} fields, found ${header.length}`,
          },
        ],
        rows: null,
        header,
      };
    }
    dataRows = matrix.slice(1);
  } else {
    dataRows = matrix;
  }

  const headerLines = hasHeaderRow ? 1 : 0;
  const rows: Array<Record<string, unknown>> = [];
  const parsers = options?.parsers;
  const conversionErrors: CsvImportError[] = [];
  dataRows.forEach((cells, index) => {
    const row = index + 1 + headerLines;
    if (cells.length !== columns.length) {
      errors.push({
        row,
        message: `Row ${row}: expected ${columns.length} fields, found ${cells.length}`,
      });
      return;
    }
    const record: Record<string, unknown> = {};
    columns.forEach((column, columnIndex) => {
      const field = column.accessorKey ?? column.id;
      const text = cells[columnIndex] ?? "";
      const parser =
        parsers !== undefined && Object.prototype.hasOwnProperty.call(parsers, column.id)
          ? parsers[column.id]
          : undefined;
      const converted = convertCell(column, text, parser);
      if (!converted.ok) {
        conversionErrors.push({
          row,
          column: column.id,
          message: `Row ${row}, column ${headerText(column)}: ${converted.message}`,
        });
      }
      // defineProperty keeps "__proto__"-style fields as own data properties
      // instead of touching the prototype.
      Object.defineProperty(record, field, {
        value: converted.ok ? converted.value : text,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    });
    rows.push(record);
  });

  if (errors.length > 0) return { ok: false, errors, rows: null, header };
  return { ok: true, errors: conversionErrors, rows, header };
}
