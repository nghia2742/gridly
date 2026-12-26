import { parseTsv, type BatchCellEdit } from "@niano/gridly-core";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import type { WriteEdits } from "../data/writeCells.js";
import { prepareCellValue, type EditPolicy } from "../editing/cellValue.js";
import { defaultLabels, type GridLabels } from "../labels.js";

export interface PasteOrders {
  rowIds: string[];
  columnIds: string[];
}

export interface PasteResult {
  ok: boolean;
  error?: string;
}

/** Size of the selected range a paste goes into, in rows and columns. */
export interface PasteArea {
  rows: number;
  columns: number;
}

/**
 * Repeats the pasted block over the selected range when the range is an exact
 * multiple of it, as spreadsheets do: one value fills the whole selection. Any
 * other range gets the block once.
 */
function tile(matrix: string[][], area: PasteArea | undefined): string[][] {
  const height = matrix.length;
  const width = Math.max(...matrix.map((row) => row.length));
  if (area === undefined || width === 0) return matrix;
  if (area.rows % height !== 0 || area.columns % width !== 0) return matrix;
  if (area.rows === height && area.columns === width) return matrix;
  return Array.from({ length: area.rows }, (_, row) =>
    Array.from(
      { length: area.columns },
      (_, column) => matrix[row % height]?.[column % width] ?? "",
    ),
  );
}

/**
 * Multi-cell paste (GRID-018): maps a parsed TSV matrix onto target cells
 * starting at the anchor, repeats it over a larger selection it fits into, skips
 * read-only cells, converts every pasted value, clips at grid edges without
 * wrapping or extending, keeps invalid values (the form reports them as errors),
 * and records the whole paste with one `write` call, so it is one undo step.
 */
export function pasteTsv<TData>(deps: {
  tsv: string;
  anchor: { rowId: string; columnId: string };
  /** The selected range that starts at the anchor. */
  area?: PasteArea | undefined;
  orders: PasteOrders;
  columns: readonly GridColumnMeta[];
  displayedRows: Array<{ id: string; original: TData }>;
  write: WriteEdits;
  policy: EditPolicy;
  labels?: GridLabels;
}): PasteResult {
  const { tsv, anchor, area, orders, columns, displayedRows, write, policy } = deps;
  const labels = deps.labels ?? defaultLabels;
  const parsed = parseTsv(tsv);
  if (parsed.length === 0) return { ok: true };
  const matrix = tile(parsed, area);
  const anchorRow = orders.rowIds.indexOf(anchor.rowId);
  const anchorColumn = orders.columnIds.indexOf(anchor.columnId);
  if (anchorRow === -1 || anchorColumn === -1) {
    return { ok: false, error: "Paste anchor is not visible" };
  }
  const originals = new Map(displayedRows.map((row) => [row.id, row.original]));
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const edits: BatchCellEdit[] = [];
  let skippedReadOnly = false;
  matrix.forEach((cells, i) => {
    const rowId = orders.rowIds[anchorRow + i];
    if (rowId === undefined) return;
    const original = originals.get(rowId) as Record<string, unknown> | undefined;
    cells.forEach((raw, j) => {
      const columnId = orders.columnIds[anchorColumn + j];
      if (columnId === undefined) return;
      const column = columnsById.get(columnId);
      if (!isCellEditable(column, original)) {
        skippedReadOnly = true;
        return;
      }
      // Convert every pasted value before the write; an invalid one is kept as it is.
      const current = original?.[column?.accessorKey ?? columnId];
      const kindValue = policy.kindValue(rowId, columnId, current);
      const prepared = prepareCellValue(column, kindValue, raw, "paste", original);
      edits.push({ rowId, columnId, value: prepared.value });
    });
  });
  if (edits.length === 0) {
    return skippedReadOnly ? { ok: false, error: labels.grid.pasteReadOnly } : { ok: true };
  }
  return write(edits) ? { ok: true } : { ok: false, error: labels.grid.pasteConflict };
}
