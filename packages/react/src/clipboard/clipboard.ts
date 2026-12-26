import { serializeTsv, type BatchCellEdit } from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import { defaultLabels, type GridLabels } from "../labels.js";
import type { WriteEdits } from "../data/writeCells.js";
import { rememberCopied } from "./copied.js";

/**
 * Browser clipboard interactions for the Grid (GRID-017).
 *
 * Browser APIs are only touched inside handlers, never during module
 * initialization. Clipboard permission failures fall back to the legacy
 * execCommand path and report failure instead of throwing.
 */

/** Minimal table surface the clipboard helpers need. */
export interface ClipboardTable<TData = unknown> {
  getSelectedCellCount: () => number;
  getSelectedCellRangesData: () => unknown[][][];
  /** Where the ranges above are, counting shown columns from the left. */
  getCellSelectionBounds: () => { minColumnIndex: number }[];
  /** The rows with a selected cell. */
  getCellSelectionRowIds: () => readonly string[];
  getHeaderGroups: () => { headers: { column: { id: string } }[] }[];
  getRowModel: () => {
    rows: Array<{
      getAllCells: () => Array<{
        getIsSelected: () => boolean;
        column: { id: string };
        row: { id: string; original: TData };
      }>;
      id: string;
    }>;
  };
}

/**
 * These columns of these rows as if they were selected: the active cell while nothing is
 * selected, and ticked rows. `firstColumn` is the place of the first one among the shown columns.
 */
export function blockOfCells<TData>(
  table: Pick<ClipboardTable, "getHeaderGroups">,
  rows: readonly { id: string; original: TData; getValue: (columnId: string) => unknown }[],
  columnIds: readonly string[],
  firstColumn = 0,
): ClipboardTable<TData> {
  return {
    getSelectedCellCount: () => rows.length * columnIds.length,
    getSelectedCellRangesData: () => [rows.map((row) => columnIds.map((id) => row.getValue(id)))],
    getCellSelectionBounds: () => [{ minColumnIndex: firstColumn }],
    getCellSelectionRowIds: () => rows.map(({ id }) => id),
    getHeaderGroups: () => table.getHeaderGroups(),
    getRowModel: () => ({
      rows: rows.map((row) => ({
        id: row.id,
        getAllCells: () =>
          columnIds.map((id) => ({ getIsSelected: () => true, column: { id }, row })),
      })),
    }),
  };
}

/** Builds TSV text from the current cell selection; null when nothing is selected. */
export function selectionToTsv(
  table: ClipboardTable,
  columns: readonly GridColumnMeta[],
): string | null {
  return selectionText(table, columns)?.tsv ?? null;
}

/**
 * The TSV text of the selection, and the numbers in it by row and column of that text. With
 * `headers`, each range starts with a line of the header texts of its columns.
 */
function selectionText(table: ClipboardTable, columns: readonly GridColumnMeta[], headers = false) {
  if (table.getSelectedCellCount() === 0) return null;
  const regions = table.getSelectedCellRangesData() ?? [];
  if (regions.length === 0) return null;
  const bounds = table.getCellSelectionBounds();
  const shown = table
    .getHeaderGroups()
    .flatMap((group) => group.headers.map((header) => header.column.id))
    .map((id) => columns.find((column) => column.id === id));
  const parts: string[] = [];
  const numbers: (number | undefined)[][] = [];
  regions.forEach((region, index) => {
    const first = bounds[index]?.minColumnIndex ?? 0;
    // An empty line stands between two ranges.
    if (index > 0) numbers.push([]);
    const rows = region.map((row) => {
      const cells = row.map((value, offset) => {
        const column = shown[first + offset];
        return { value, type: cellTypeOf(column, value), column };
      });
      numbers.push(
        cells.map(({ value, type }) =>
          typeof value === "number" && type.valueKind === "number" ? value : undefined,
        ),
      );
      return cells.map(({ value, type, column }) => type.toText(value, column));
    });
    if (headers) {
      const width = region[0]?.length ?? 0;
      const names = shown
        .slice(first, first + width)
        .map((column) => (typeof column?.header === "string" ? column.header : (column?.id ?? "")));
      rows.unshift(names);
      numbers.splice(numbers.length - region.length, 0, []);
    }
    parts.push(serializeTsv(rows));
  });
  return { tsv: parts.join("\n\n"), numbers };
}

/** Copies the current selection as TSV; returns false on failure or empty selection. */
export async function copySelection(
  table: ClipboardTable,
  columns: readonly GridColumnMeta[],
  headers = false,
): Promise<boolean> {
  const copied = selectionText(table, columns, headers);
  if (copied === null) return false;
  const { tsv, numbers } = copied;
  const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
  if (clipboard !== undefined && typeof clipboard.writeText === "function") {
    try {
      await clipboard.writeText(tsv);
      rememberCopied(tsv, numbers);
      return true;
    } catch {
      return false;
    }
  }
  if (!legacyCopy(tsv)) return false;
  rememberCopied(tsv, numbers);
  return true;
}

export interface CutResult {
  ok: boolean;
  error?: string;
}

/**
 * Cut semantics: copy the selection, then clear its editable cells to an empty
 * string (unchecked for a checkbox column) in one immutable next-data commit. Cells in read-only columns are
 * copied but kept. The cleared values are not validated: the form keeps them
 * and reports any that are invalid.
 */
export async function cutSelection<TData>(
  table: ClipboardTable<TData>,
  columns: readonly GridColumnMeta[],
  write: WriteEdits,
  labels: GridLabels = defaultLabels,
): Promise<CutResult> {
  const edits = clearEdits(table, columns);
  if (edits.length === 0) {
    return { ok: false, error: labels.grid.cutReadOnly };
  }
  if (!(await copySelection(table, columns))) return { ok: false, error: labels.grid.cutFailed };
  return write(edits) ? { ok: true } : { ok: false, error: labels.grid.cutConflict };
}

/**
 * The selected cells that can change. Only the selected rows are looked into: asking every cell
 * of a large table whether it is selected takes long enough to be noticed.
 */
function* editableSelection<TData>(
  table: ClipboardTable<TData>,
  columns: readonly GridColumnMeta[],
) {
  const selectedRows = new Set(table.getCellSelectionRowIds());
  if (selectedRows.size === 0) return;
  const byId = new Map(columns.map((column) => [column.id, column]));
  for (const row of table.getRowModel().rows) {
    if (!selectedRows.has(row.id)) continue;
    for (const cell of row.getAllCells()) {
      const column = byId.get(cell.column.id);
      if (column === undefined || !isCellEditable(column, cell.row.original)) continue;
      if (cell.getIsSelected()) yield { row: cell.row, column };
    }
  }
}

/** Whether cut and the Delete key have a cell to empty. Stops at the first one. */
export function canClear<TData>(
  table: ClipboardTable<TData>,
  columns: readonly GridColumnMeta[],
): boolean {
  return editableSelection(table, columns).next().done !== true;
}

/** The edits that empty the selected editable cells, for cut and the Delete key. */
export function clearEdits<TData>(
  table: ClipboardTable<TData>,
  columns: readonly GridColumnMeta[],
): BatchCellEdit[] {
  const edits: BatchCellEdit[] = [];
  for (const { row, column } of editableSelection(table, columns)) {
    const { empty, equals = Object.is } = cellTypeOf(column);
    const current = (row.original as Record<string, unknown>)[column.accessorKey ?? column.id];
    // A cell that is empty in another way, such as `null` for `[]`, stays as it is.
    const value = equals(current, empty()) ? current : empty();
    edits.push({ rowId: row.id, columnId: column.id, value });
  }
  return edits;
}

/** Legacy document.execCommand fallback; returns false when unavailable or denied. */
function legacyCopy(tsv: string): boolean {
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = tsv;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  // Safari on iPhone zooms the page into a focused field with smaller text.
  textarea.style.fontSize = "16px";
  document.body.appendChild(textarea);
  try {
    textarea.select();
    textarea.setSelectionRange(0, tsv.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}
