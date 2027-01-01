import { choiceKind } from "../cellTypes/choiceKind.js";
import { resolveColumns } from "../columns/resolveColumns.js";
import { parseCsv, serializeCsv } from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import { defaultCellLabels } from "../cellTypes/messages.js";
import { notationDoubt } from "../cellTypes/numberFormat.js";
import type { GridColumnMeta, GridColumnVisibilityState } from "../components/types.js";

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
  /** Header texts of file columns that match no column; their cells are not imported. Empty without header matching. */
  unmatched: string[];
  /** Ids of columns the file has no column for; `rows` have no field for them. Empty without header matching. */
  missing: string[];
}

/** Converts the text of one CSV cell to a value. Throw an `Error` to report that the text is invalid; its message is reported in `CsvImportResult.errors`. */
export type CsvParser = (text: string) => unknown;

export interface CsvImportOptions {
  /** The grid's `locale`, for columns without one of their own. */
  locale?: string;
  /**
   * Converts the text of a column's cells, keyed by column id. Overrides the
   * default conversion. Other columns convert like pasted text, by their `editor`;
   * without one the cells stay text.
   */
  parsers?: Record<string, CsvParser>;
  /** First CSV row is a header row, excluded from data rows. Default false. */
  hasHeaderRow?: boolean;
  /**
   * How file columns find their column. `"header"` (default with `hasHeaderRow`): by the
   * header text, then the column id, ignoring case and surrounding spaces. `"position"`:
   * the first file column is the first column, and so on; the file needs exactly as many.
   * Without a header row, position is the only way.
   */
  matchBy?: "header" | "position";
}

export interface CsvExportOptions {
  /** The grid's `locale`, for columns without one of their own. */
  locale?: string;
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
  if (column.required === false && text.trim() === "") {
    return { ok: true, value: cellTypeOf(column).empty() };
  }
  // Same conversion as paste. A value the column rejects is kept and reported by the form.
  const parse = cellTypeOf(column).parse;
  return parse?.(text, column, "paste", defaultCellLabels) ?? { ok: true, value: text };
}

function headerText(column: GridColumnMeta): string {
  return typeof column.header === "string" && column.header.length > 0 ? column.header : column.id;
}

/** The name of a column whose header text and id both lead to other columns. */
const fullName = (column: GridColumnMeta) => `${headerText(column)} [${column.id}]`;

const exactly = (name: string) => name;
const anyCase = (name: string) => name.toLowerCase();

type NameOf = (column: GridColumnMeta) => string;

/**
 * Finds the column a name means among these ways of naming one, in order, and the same case
 * before any case. Null when no column has the name, `"many"` when it could be more than one.
 */
function finderBy(ways: ReadonlyArray<readonly [readonly GridColumnMeta[], NameOf]>) {
  const passes = ways.flatMap(([columns, nameOf]) =>
    [exactly, anyCase].map((fold) => {
      const found = new Map<string, GridColumnMeta | "many">();
      for (const column of columns) {
        const name = fold(nameOf(column).trim());
        found.set(name, found.has(name) ? "many" : column);
      }
      return { fold, found };
    }),
  );
  return (text: string): GridColumnMeta | "many" | null => {
    const name = text.trim();
    let several = false;
    for (const { fold, found } of passes) {
      const column = found.get(fold(name));
      if (column === "many") several = true;
      else if (column !== undefined) return column;
    }
    return several ? "many" : null;
  };
}

/**
 * Finds the column a header cell means: its `header` text before its id. A column that neither
 * leads to is found by its full name.
 */
function columnFinder(columns: readonly GridColumnMeta[]) {
  const plain = [
    [columns, headerText],
    [columns, (column: GridColumnMeta) => column.id],
  ] as const;
  const named = new Set<GridColumnMeta>();
  let find = finderBy(plain);
  // A full name can be another column's header, which then needs its own.
  for (;;) {
    const hidden = columns.filter(
      (column) =>
        !named.has(column) && find(headerText(column)) !== column && find(column.id) !== column,
    );
    if (hidden.length === 0) return find;
    for (const column of hidden) named.add(column);
    find = finderBy([[[...named], fullName], ...plain]);
  }
}

/** The column of each file column by its header, and what is wrong with the header row. */
function matchHeader(header: string[], columns: readonly GridColumnMeta[]) {
  const find = columnFinder(columns);
  const errors: CsvImportError[] = [];
  const unmatched: string[] = [];
  const taken = new Set<GridColumnMeta>();
  const places = header.map((text) => {
    const column = find(text);
    if (column === "many") {
      errors.push({ row: 1, message: `Header row: "${text}" matches more than one column` });
    } else if (column === null) unmatched.push(text);
    else if (taken.has(column)) {
      errors.push({
        row: 1,
        message: `Header row: more than one column for "${headerText(column)}"`,
        column: column.id,
      });
    } else {
      taken.add(column);
      return column;
    }
    return undefined;
  });
  if (errors.length === 0 && taken.size === 0) {
    errors.push({ row: 1, message: "Header row: no header matches a column" });
  }
  const missing = columns.filter((column) => !taken.has(column)).map((column) => column.id);
  return { places, errors, unmatched, missing };
}

function cellText(value: unknown, column: GridColumnMeta): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  if (
    typeof value === "object" &&
    value !== null &&
    choiceKind(column) !== "many" &&
    column.editor !== "file"
  ) {
    try {
      return JSON.stringify(value) ?? "";
    } catch {
      return "";
    }
  }
  return cellTypeOf(column, value).toText(value, column);
}

/**
 * Exports rows to CSV with explicit semantics: exactly the rows passed, in
 * order, become data rows; the header row (column headers falling back to
 * column ids) is included by default. Pass the source `data` prop to export
 * source data; pass a displayed snapshot to export the currently displayed
 * rows. Cells serialize null/undefined as empty, a multi-select as its values with commas,
 * a formatted number with the decimal separator of its `locale`, other objects as JSON and
 * everything else as String(value). Valid `Date` values are written as ISO 8601 so they read
 * back with `csvParsers.isoDate`. Fields resolve through `accessorKey` falling back to
 * the column id. A header text that would not lead `importCsv` back to its column, because
 * another column shares it, is written as the column id, or as `header [id]` when the id
 * leads elsewhere too.
 */
export function exportCsv<TData>(
  rows: TData[],
  givenColumns: readonly GridColumnMeta[],
  options?: CsvExportOptions,
): string {
  const allColumns = resolveColumns(givenColumns, options?.locale);
  const hidden = options?.includeHiddenColumns === true ? undefined : options?.columnVisibility;
  const columns =
    hidden === undefined ? allColumns : allColumns.filter((column) => hidden[column.id] !== false);
  const includeHeader = options?.includeHeader ?? true;
  const matrix: string[][] = [];
  if (includeHeader) {
    // Among all columns, as `importCsv` gets them: a name is written only if it leads back.
    const find = columnFinder(allColumns);
    matrix.push(
      columns.map(
        (column) =>
          [headerText(column), column.id].find((name) => find(name) === column) ?? fullName(column),
      ),
    );
  }
  for (const row of rows) {
    const record = row as Record<string, unknown>;
    matrix.push(
      columns.map((column) => {
        const field = column.accessorKey ?? column.id;
        return cellText(record[field], column);
      }),
    );
  }
  return serializeCsv(matrix);
}

/**
 * Imports CSV text: parses the basic dialect, consumes an optional header row,
 * and validates every data row against the field count of the file. Returns a
 * preview with all errors (row-indexed, actionable) instead of throwing; `ok`
 * false means no rows are committed. With a header row, file columns find their
 * column by name (see `matchBy`); without one they map positionally to columns in
 * declaration order. `parsers` and the `editor` of a column convert its text,
 * other cells stay strings.
 */
export function importCsv(
  text: string,
  givenColumns: readonly GridColumnMeta[],
  options?: CsvImportOptions,
): CsvImportResult {
  const columns = resolveColumns(givenColumns, options?.locale);
  const hasHeaderRow = options?.hasHeaderRow ?? false;
  const errors: CsvImportError[] = [];
  const matrix = parseCsv(text);

  let header: string[] | null = null;
  let dataRows = matrix;
  /** The column of each file column; undefined for one that is not imported. */
  let places: readonly (GridColumnMeta | undefined)[] = columns;
  let unmatched: string[] = [];
  let missing: string[] = [];
  const rejected = (errors: CsvImportError[]): CsvImportResult => ({
    ok: false,
    errors,
    rows: null,
    header,
    unmatched,
    missing,
  });
  if (hasHeaderRow) {
    if (matrix.length === 0) {
      return rejected([{ row: null, message: "CSV document is empty; expected a header row" }]);
    }
    header = matrix[0] ?? [];
    dataRows = matrix.slice(1);
    if (options?.matchBy === "position") {
      if (header.length !== columns.length) {
        const message = `Header row: expected ${columns.length} fields, found ${header.length}`;
        return rejected([{ row: 1, message }]);
      }
    } else {
      const matched = matchHeader(header, columns);
      ({ places, unmatched, missing } = matched);
      if (matched.errors.length > 0) return rejected(matched.errors);
    }
  }
  // Values are set in column order, whatever order the file has them in.
  const sources = columns.flatMap((column) => {
    const at = places.indexOf(column);
    return at === -1 ? [] : [{ column, at }];
  });
  const fieldCount = places.length;

  const headerLines = hasHeaderRow ? 1 : 0;
  const rows: Array<Record<string, unknown>> = [];
  const parsers = options?.parsers;
  const conversionErrors: CsvImportError[] = [];
  const doubts = new Map(
    sources.flatMap(({ column, at }) => {
      if (column.format === undefined || parsers?.[column.id] !== undefined) return [];
      const texts = dataRows.map((cells) => cells[at] ?? "");
      return [[column.id, notationDoubt(texts, column.format, column.locale)] as const];
    }),
  );
  dataRows.forEach((cells, index) => {
    const row = index + 1 + headerLines;
    if (cells.length !== fieldCount) {
      errors.push({
        row,
        message: `Row ${row}: expected ${fieldCount} fields, found ${cells.length}`,
      });
      return;
    }
    const record: Record<string, unknown> = {};
    sources.forEach(({ column, at }) => {
      const field = column.accessorKey ?? column.id;
      const text = cells[at] ?? "";
      const parser =
        parsers !== undefined && Object.prototype.hasOwnProperty.call(parsers, column.id)
          ? parsers[column.id]
          : undefined;
      const converted = doubts.get(column.id)?.(text)
        ? { ok: false as const, message: defaultCellLabels.ambiguousNumber }
        : convertCell(column, text, parser);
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

  if (errors.length > 0) return rejected(errors);
  return { ok: true, errors: conversionErrors, rows, header, unmatched, missing };
}
