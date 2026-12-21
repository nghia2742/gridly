import { parseTsv, type BatchCellEdit } from "@niano/gridly-core";
import type { GridColumnMeta } from "../components/types.js";
import type { WriteEdits } from "../data/writeCells.js";
import { prepareCellValue, type EditPolicy } from "../editing/cellValue.js";

export interface PasteOrders {
  rowIds: string[];
  columnIds: string[];
}

export interface PasteResult {
  ok: boolean;
  error?: string;
}

/**
 * Multi-cell paste (GRID-018): maps a parsed TSV matrix onto target cells
 * starting at the anchor, skips cells in read-only columns, converts every pasted value,
 * clips at grid edges without wrapping or extending, keeps invalid values
 * (the form reports them as errors), and records the whole
 * paste with one `write` call, so it is one undo step.
 */
export function pasteTsv<TData>(deps: {
  tsv: string;
  anchor: { rowId: string; columnId: string };
  orders: PasteOrders;
  columns: readonly GridColumnMeta[];
  displayedRows: Array<{ id: string; original: TData }>;
  write: WriteEdits;
  policy: EditPolicy;
}): PasteResult {
  const { tsv, anchor, orders, columns, displayedRows, write, policy } = deps;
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
  // Convert every pasted value before the write; an invalid one is kept as it is.
  const originals = new Map(displayedRows.map((row) => [row.id, row.original]));
  for (const edit of edits) {
    const column = columns.find((entry) => entry.id === edit.columnId);
    const original = originals.get(edit.rowId) as Record<string, unknown> | undefined;
    const current = original?.[column?.accessorKey ?? edit.columnId];
    const kindValue = policy.kindValue(edit.rowId, edit.columnId, current);
    const prepared = prepareCellValue(column, kindValue, edit.value, "paste");
    edit.value = prepared.value;
  }
  return write(edits) ? { ok: true } : { ok: false, error: "Paste rejected: the data has changed" };
}
