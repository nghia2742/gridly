import { serializeTsv, type BatchCellEdit, type RangeBounds } from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import { defaultLabels, type GridLabels } from "../labels.js";
import type { WriteEdits } from "../data/writeCells.js";
import { cellCount, isSelectedAt } from "../rowModel/selection.js";
import { valueReader } from "../rowModel/values.js";
import { rememberCopied } from "./copied.js";

/**
 * Browser clipboard interactions for the Grid (GRID-017).
 *
 * Browser APIs are only touched inside handlers, never during module
 * initialization. Clipboard permission failures fall back to the legacy
 * execCommand path and report failure instead of throwing.
 */

/** Cells as rectangles of positions: what copy, cut and Delete act on. */
export interface CellBlock<TData = unknown> {
  /** The rows the positions count in. */
  rows: {
    idAt: (position: number) => string | undefined;
    rowAt: (position: number) => TData | undefined;
    note?: (position: number) => void;
  };
  /** Every shown column, from the left. */
  columnIds: readonly string[];
  /** Rectangles that do not overlap. */
  bounds: readonly RangeBounds[];
  /** Positions cut and Delete reach, up to but not including `to`: those of the page. */
  from: number;
  to: number;
}

/** Builds TSV text from the current cell selection; null when nothing is selected. */
export function selectionToTsv(
  block: CellBlock,
  columns: readonly GridColumnMeta[],
): string | null {
  return selectionText(block, columns)?.tsv ?? null;
}

/**
 * The TSV text of the selection, and the numbers in it by row and column of that text. With
 * `headers`, each range starts with a line of the header texts of its columns.
 */
function selectionText(block: CellBlock, columns: readonly GridColumnMeta[], headers = false) {
  if (cellCount(block.bounds) === 0) return null;
  const shown = block.columnIds.map((id) => columns.find((column) => column.id === id));
  const read = shown.map(valueReader);
  const parts: string[] = [];
  const numbers: (number | undefined)[][] = [];
  block.bounds.forEach((bounds, index) => {
    const first = bounds.minColumnIndex;
    const region = Array.from(
      { length: bounds.maxRowIndex - bounds.minRowIndex + 1 },
      (_, offset) => {
        const row = block.rows.rowAt(bounds.minRowIndex + offset);
        return Array.from({ length: bounds.maxColumnIndex - first + 1 }, (_, column) =>
          read[first + column]!(row),
        );
      },
    );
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
  block: CellBlock,
  columns: readonly GridColumnMeta[],
  headers = false,
): Promise<boolean> {
  const copied = selectionText(block, columns, headers);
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
  block: CellBlock<TData>,
  columns: readonly GridColumnMeta[],
  write: WriteEdits,
  labels: GridLabels = defaultLabels,
): Promise<CutResult> {
  const edits = clearEdits(block, columns);
  if (edits.length === 0) {
    return { ok: false, error: labels.grid.cutReadOnly };
  }
  if (!(await copySelection(block, columns))) return { ok: false, error: labels.grid.cutFailed };
  return write(edits) ? { ok: true } : { ok: false, error: labels.grid.cutConflict };
}

/**
 * The selected cells that can change, row by row. Only the selected rows are looked into: asking
 * every cell of a large table whether it is selected takes long enough to be noticed.
 */
function* editableSelection<TData>(block: CellBlock<TData>, columns: readonly GridColumnMeta[]) {
  const { rows, bounds, from, to } = block;
  if (bounds.length === 0) return;
  const places = columns.flatMap((column) => {
    const columnIndex = block.columnIds.indexOf(column.id);
    return columnIndex === -1 ? [] : [{ column, columnIndex }];
  });
  let done = from - 1;
  for (const entry of [...bounds].sort((a, b) => a.minRowIndex - b.minRowIndex)) {
    const last = Math.min(entry.maxRowIndex, to - 1);
    for (let position = Math.max(entry.minRowIndex, done + 1); position <= last; position += 1) {
      const original = rows.rowAt(position);
      const rowId = rows.idAt(position);
      if (original === undefined || rowId === undefined) continue;
      for (const { column, columnIndex } of places) {
        if (!isSelectedAt(bounds, position, columnIndex)) continue;
        if (!isCellEditable(column, original)) continue;
        // Writing to the row finds it by its ID.
        rows.note?.(position);
        yield { rowId, original, column };
      }
    }
    done = Math.max(done, last);
  }
}

/** Whether cut and the Delete key have a cell to empty. Stops at the first one. */
export function canClear<TData>(
  block: CellBlock<TData>,
  columns: readonly GridColumnMeta[],
): boolean {
  return editableSelection(block, columns).next().done !== true;
}

/** The edits that empty the selected editable cells, for cut and the Delete key. */
export function clearEdits<TData>(
  block: CellBlock<TData>,
  columns: readonly GridColumnMeta[],
): BatchCellEdit[] {
  const edits: BatchCellEdit[] = [];
  for (const { rowId, original, column } of editableSelection(block, columns)) {
    const { empty, equals = Object.is } = cellTypeOf(column);
    const current = (original as Record<string, unknown>)[column.accessorKey ?? column.id];
    // A cell that is empty in another way, such as `null` for `[]`, stays as it is.
    const value = equals(current, empty()) ? current : empty();
    edits.push({ rowId, columnId: column.id, value });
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
