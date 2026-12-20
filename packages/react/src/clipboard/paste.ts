import { applyBatch, parseTsv, type BatchCellEdit } from "@gridly/core";
import type { GridColumnMeta } from "../components/types.js";
import { cellKind, defaultColumnValidate } from "../components/columnValidate.js";

export interface PasteOrders {
  rowIds: string[];
  columnIds: string[];
}

export interface PasteResult {
  ok: boolean;
  error?: string;
  transaction?:
    | {
        changes: Array<{
          address: { rowId: string; columnId: string };
          previous: unknown;
          next: unknown;
        }>;
      }
    | undefined;
}

/**
 * Multi-cell paste (GRID-018): maps a parsed TSV matrix onto target cells
 * starting at the anchor, skips cells in read-only columns, validates every pasted value first (all-or-nothing),
 * clips at grid edges without wrapping or extending, and records the whole
 * paste as one history transaction through core applyBatch.
 */
export function pasteTsv<TData>(deps: {
  tsv: string;
  anchor: { rowId: string; columnId: string };
  orders: PasteOrders;
  columns: readonly GridColumnMeta[];
  data: TData[];
  displayedRows: Array<{ id: string; original: TData }>;
  onDataChange?: ((nextData: TData[]) => void) | undefined;
}): PasteResult {
  const { tsv, anchor, orders, columns, data, displayedRows, onDataChange } = deps;
  const matrix = parseTsv(tsv);
  if (matrix.length === 0) return { ok: true };
  const anchorRow = orders.rowIds.indexOf(anchor.rowId);
  const anchorColumn = orders.columnIds.indexOf(anchor.columnId);
  if (anchorRow === -1 || anchorColumn === -1) {
    return { ok: false, error: "Paste anchor is not visible" };
  }
  const edits: BatchCellEdit[] = [];
  let skippedReadOnly = false;
  for (let i = 0; i < matrix.length; i += 1) {
    const row = matrix[i] ?? [];
    const targetRowIndex = anchorRow + i;
    const rowId = orders.rowIds[targetRowIndex];
    if (rowId === undefined) continue;
    for (let j = 0; j < row.length; j += 1) {
      const raw = row[j] ?? "";
      const targetColumnIndex = anchorColumn + j;
      const columnId = orders.columnIds[targetColumnIndex];
      if (columnId === undefined) continue;
      const column = columns.find((entry) => entry.id === columnId);
      if (column?.editable !== true) {
        skippedReadOnly = true;
        continue;
      }
      edits.push({ rowId, columnId, value: raw });
    }
  }
  if (edits.length === 0) {
    return skippedReadOnly
      ? { ok: false, error: "Paste rejected: the target cells are read-only" }
      : { ok: true };
  }
  // Validate every pasted value before any write: all-or-nothing policy.
  const coreColumns = columns.map((column) => ({
    id: column.id,
    accessorKey: column.accessorKey,
  }));
  const originals = new Map(displayedRows.map((row) => [row.id, row.original]));
  for (const edit of edits) {
    const column = columns.find((entry) => entry.id === edit.columnId);
    const original = originals.get(edit.rowId) as Record<string, unknown> | undefined;
    const kind = cellKind(column, original?.[column?.accessorKey ?? edit.columnId]);
    let parsed: unknown = edit.value;
    if (kind === "number") {
      const numeric = Number(edit.value);
      // Number("") and Number(" ") are 0, so blank text needs its own check.
      if (String(edit.value).trim() === "" || Number.isNaN(numeric)) {
        return { ok: false, error: "Paste rejected: invalid number in pasted data" };
      }
      parsed = numeric;
    }
    const validate = column?.validate ?? defaultColumnValidate(kind, column?.schema as never);
    const message = validate(parsed);
    if (message !== null) {
      return { ok: false, error: `Paste rejected: ${message}` };
    }
    edit.value = parsed;
  }
  const wrapperRows = displayedRows.map((row) => ({
    id: row.id,
    data: row.original as unknown,
  }));
  const originalIndex = new Map<unknown, number>();
  data.forEach((row, index) => originalIndex.set(row as unknown, index));
  const wrapperIndex = wrapperRows.map((wrapper) => originalIndex.get(wrapper.data));
  const result = applyBatch(wrapperRows as never, edits as never, coreColumns as never);
  if (result.status !== "applied") {
    return { ok: false, error: "Paste rejected: target cells not writable" };
  }
  const next = [...data];
  result.rows.forEach((updated, index) => {
    const target = wrapperIndex[index];
    if (target === undefined) return;
    next[target] = updated.data as TData;
  });
  onDataChange?.(next);
  return { ok: true, transaction: result.transaction as PasteResult["transaction"] };
}
