import { serializeTsv } from "@gridly/core";
import { cellKind, defaultColumnValidate } from "../components/columnValidate.js";
import type { GridColumnMeta } from "../components/types.js";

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
  getRowModel: () => {
    rows: Array<{
      getAllCells: () => Array<{
        getIsSelected: () => boolean;
        column: { id: string };
        row: { original: TData };
      }>;
    }>;
  };
}

/** Builds TSV text from the current cell selection; null when nothing is selected. */
export function selectionToTsv(table: ClipboardTable): string | null {
  if (table.getSelectedCellCount() === 0) return null;
  const regions = table.getSelectedCellRangesData() ?? [];
  if (regions.length === 0) return null;
  const parts = regions.map((region) =>
    region.map((row) => row.map((value) => (value == null ? "" : String(value)))),
  );
  return parts.map((rows) => serializeTsv(rows as string[][])).join("\n\n");
}

/** Copies the current selection as TSV; returns false on failure or empty selection. */
export async function copySelection(table: ClipboardTable): Promise<boolean> {
  const tsv = selectionToTsv(table);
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
 * string in one immutable next-data commit. Cells in read-only columns are
 * copied but kept. Every clear is validated before anything happens
 * (all-or-nothing), so a rejected cut leaves both data and clipboard alone.
 */
export async function cutSelection<TData>(
  table: ClipboardTable<TData>,
  data: TData[],
  columns: readonly GridColumnMeta[],
  onDataChange?: (nextData: TData[]) => void,
): Promise<CutResult> {
  const fieldsByRow = new Map<TData, Set<string>>();
  for (const row of table.getRowModel().rows) {
    for (const cell of row.getAllCells()) {
      if (!cell.getIsSelected()) continue;
      const column = columns.find((entry) => entry.id === cell.column.id);
      if (column?.editable !== true) continue;
      const field = column.accessorKey ?? column.id;
      const original = cell.row.original;
      const kind = cellKind(column, (original as Record<string, unknown>)[field]);
      const validate = column.validate ?? defaultColumnValidate(kind, column.schema);
      const message = validate("");
      if (message !== null) return { ok: false, error: `Cut rejected: ${message}` };
      const fields = fieldsByRow.get(original) ?? new Set<string>();
      fields.add(field);
      fieldsByRow.set(original, fields);
    }
  }
  if (fieldsByRow.size === 0) {
    return { ok: false, error: "Cut rejected: the selected cells are read-only" };
  }
  if (!(await copySelection(table))) return { ok: false, error: "Clipboard cut failed" };
  onDataChange?.(
    data.map((entry) => {
      const fields = fieldsByRow.get(entry);
      if (fields === undefined) return entry;
      const clone = { ...(entry as object) } as Record<string, unknown>;
      for (const field of fields) clone[field] = "";
      return clone as TData;
    }),
  );
  return { ok: true };
}

/** Legacy document.execCommand fallback; returns false when unavailable or denied. */
function legacyCopy(tsv: string): boolean {
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = tsv;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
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
