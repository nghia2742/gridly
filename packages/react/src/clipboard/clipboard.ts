import { serializeTsv } from "@gridly/core";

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

/** Clears every selected cell to an empty string in one immutable next-data commit. */
export function clearSelectedCells<TData>(
  table: ClipboardTable<TData>,
  data: TData[],
  columns: Array<{ id: string; accessorKey?: string }>,
  onDataChange?: (nextData: TData[]) => void,
): boolean {
  const rows = table.getRowModel().rows;
  const fieldsByRow = new Map<TData, Set<string>>();
  let touched = false;
  for (const row of rows) {
    for (const cell of row.getAllCells()) {
      if (!cell.getIsSelected()) continue;
      const column = columns.find((entry) => entry.id === cell.column.id);
      const field = column?.accessorKey ?? cell.column.id;
      const original = cell.row.original;
      let fields = fieldsByRow.get(original);
      if (fields === undefined) {
        fields = new Set<string>();
        fieldsByRow.set(original, fields);
      }
      fields.add(field);
      touched = true;
    }
  }
  if (!touched) return false;
  const next: TData[] = data.map((entry) => {
    const fields = fieldsByRow.get(entry);
    if (fields === undefined || fields.size === 0) return entry;
    const clone = { ...(entry as object) } as Record<string, unknown>;
    for (const field of fields) clone[field] = "";
    return clone as TData;
  });
  if (!touched) return false;
  onDataChange?.(next);
  return true;
}

/** Cut semantics: copy the selection, then clear the selected cells. */
export async function cutSelection<TData>(
  table: ClipboardTable<TData>,
  data: TData[],
  columns: Array<{ id: string; accessorKey?: string }>,
  onDataChange?: (nextData: TData[]) => void,
): Promise<boolean> {
  const copied = await copySelection(table);
  if (!copied) return false;
  return clearSelectedCells(table, data, columns, onDataChange);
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
