import { serializeTsv, type BatchCellEdit } from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import { defaultLabels, type GridLabels } from "../labels.js";
import type { WriteEdits } from "../data/writeCells.js";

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
  getHeaderGroups: () => { headers: { column: { id: string } }[] }[];
  getRowModel: () => {
    rows: Array<{
      getAllCells: () => Array<{
        getIsSelected: () => boolean;
        column: { id: string };
        row: { id: string; original: TData };
      }>;
    }>;
  };
}

/** Builds TSV text from the current cell selection; null when nothing is selected. */
export function selectionToTsv(
  table: ClipboardTable,
  columns: readonly GridColumnMeta[],
): string | null {
  if (table.getSelectedCellCount() === 0) return null;
  const regions = table.getSelectedCellRangesData() ?? [];
  if (regions.length === 0) return null;
  const bounds = table.getCellSelectionBounds();
  const shown = table
    .getHeaderGroups()
    .flatMap((group) => group.headers.map((header) => header.column.id))
    .map((id) => columns.find((column) => column.id === id));
  const parts = regions.map((region, index) => {
    const first = bounds[index]?.minColumnIndex ?? 0;
    return region.map((row) =>
      row.map((value, offset) => {
        const column = shown[first + offset];
        return cellTypeOf(column, value).toText(value, column);
      }),
    );
  });
  return parts.map((rows) => serializeTsv(rows)).join("\n\n");
}

/** Copies the current selection as TSV; returns false on failure or empty selection. */
export async function copySelection(
  table: ClipboardTable,
  columns: readonly GridColumnMeta[],
): Promise<boolean> {
  const tsv = selectionToTsv(table, columns);
  if (tsv === null) return false;
  const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
  if (clipboard !== undefined && typeof clipboard.writeText === "function") {
    try {
      await clipboard.writeText(tsv);
      return true;
    } catch {
      return false;
    }
  }
  return legacyCopy(tsv);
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

/** The edits that empty the selected editable cells, for cut and the Delete key. */
export function clearEdits<TData>(
  table: ClipboardTable<TData>,
  columns: readonly GridColumnMeta[],
): BatchCellEdit[] {
  const edits: BatchCellEdit[] = [];
  for (const row of table.getRowModel().rows) {
    for (const cell of row.getAllCells()) {
      if (!cell.getIsSelected()) continue;
      const column = columns.find((entry) => entry.id === cell.column.id);
      if (column === undefined || !isCellEditable(column, cell.row.original)) continue;
      const { empty, equals = Object.is } = cellTypeOf(column);
      const current = (cell.row.original as Record<string, unknown>)[
        column.accessorKey ?? column.id
      ];
      // A cell that is empty in another way, such as `null` for `[]`, stays as it is.
      const value = equals(current, empty()) ? current : empty();
      edits.push({ rowId: cell.row.id, columnId: column.id, value });
    }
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
