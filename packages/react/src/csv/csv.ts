import { parseCsv, serializeCsv } from "@niano/gridly-core";
import type { GridColumnMeta, GridColumnVisibilityState } from "../components/types.js";

/**
 * CSV import/export helpers for the Grid (GRID-020).
 *
 * Basic CSV dialect, not full Excel compatibility: no formulas, no type
 * inference, no workbook semantics. See docs/API.md for the full contract.
 */

/** One actionable CSV import problem. `row` is null for document-level errors, otherwise the 1-based logical CSV row (header row counted when present). */
export interface CsvImportError {
  row: number | null;
  message: string;
}

/** Import result: `ok` false means nothing should be committed (all-or-nothing). */
export interface CsvImportResult {
  ok: boolean;
  errors: CsvImportError[];
  /** Mapped rows keyed by the column field (`accessorKey` falling back to column id); null when rejected. */
  rows: Array<Record<string, string>> | null;
  /** Header cells when `hasHeaderRow` consumed them; otherwise null. */
  header: string[] | null;
}

export interface CsvImportOptions {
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

function headerText(column: GridColumnMeta): string {
  return typeof column.header === "string" && column.header.length > 0 ? column.header : column.id;
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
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
 * else as String(value). Fields resolve through `accessorKey` falling back to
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
 * declaration order and stay strings; the consumer converts types (documented
 * limitation: no type inference).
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
  const rows: Array<Record<string, string>> = [];
  dataRows.forEach((cells, index) => {
    const row = index + 1 + headerLines;
    if (cells.length !== columns.length) {
      errors.push({
        row,
        message: `Row ${row}: expected ${columns.length} fields, found ${cells.length}`,
      });
      return;
    }
    const record: Record<string, string> = {};
    columns.forEach((column, columnIndex) => {
      const field = column.accessorKey ?? column.id;
      // defineProperty keeps "__proto__"-style fields as own data properties
      // instead of touching the prototype.
      Object.defineProperty(record, field, {
        value: cells[columnIndex] ?? "",
        enumerable: true,
        writable: true,
        configurable: true,
      });
    });
    rows.push(record);
  });

  if (errors.length > 0) return { ok: false, errors, rows: null, header };
  return { ok: true, errors: [], rows, header };
}
