import { parseTsv, type BatchCellEdit } from "@niano/gridly-core";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import type { NewRow, WriteCellsAndRows } from "../data/writeCells.js";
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

/** Makes the rows a paste past the last row needs. Only given when the consumer asked for it. */
export interface PasteNewRows<TData> {
  create: () => TData;
  /** Gives filled rows their IDs, or says why one has no usable ID. */
  identify: (
    rows: { row: TData; created: TData }[],
  ) => { ok: true; rows: NewRow<TData>[] } | { ok: false; error: string };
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
 * wrapping (or, with `newRows`, adds the rows that are missing at the end), keeps invalid values (the form reports them as errors),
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
  write: WriteCellsAndRows<TData>;
  policy: EditPolicy;
  labels?: GridLabels;
  newRows?: PasteNewRows<TData> | undefined;
  /** Index after which rows are not loaded: a block that reaches past it is refused, not clipped. */
  lastRow?: number | undefined;
}): PasteResult {
  const { tsv, anchor, area, orders, columns, displayedRows, write, policy, newRows } = deps;
  const labels = deps.labels ?? defaultLabels;
  const parsed = parseTsv(tsv);
  if (parsed.length === 0) return { ok: true };
  const matrix = tile(parsed, area);
  const anchorRow = orders.rowIds.indexOf(anchor.rowId);
  const anchorColumn = orders.columnIds.indexOf(anchor.columnId);
  if (anchorRow === -1 || anchorColumn === -1) {
    return { ok: false, error: "Paste anchor is not visible" };
  }
  if (deps.lastRow !== undefined && anchorRow + matrix.length - 1 > deps.lastRow) {
    return { ok: false, error: labels.server.notLoaded };
  }
  const originals = new Map(displayedRows.map((row) => [row.id, row.original]));
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const edits: BatchCellEdit[] = [];
  const added: { row: TData; created: TData }[] = [];
  let skippedReadOnly = false;
  matrix.forEach((cells, i) => {
    const rowId = orders.rowIds[anchorRow + i];
    if (rowId === undefined && newRows === undefined) return;
    const created = rowId === undefined ? newRows?.create() : undefined;
    const original = (rowId === undefined ? created : originals.get(rowId)) as
      Record<string, unknown> | undefined;
    const filled: Record<string, unknown> = {};
    cells.forEach((raw, j) => {
      const columnId = orders.columnIds[anchorColumn + j];
      if (columnId === undefined) return;
      const column = columnsById.get(columnId);
      if (!isCellEditable(column, original)) {
        skippedReadOnly = true;
        return;
      }
      // Convert every pasted value before the write; an invalid one is kept as it is.
      const field = column?.accessorKey ?? columnId;
      const current = original?.[field];
      const kindValue = rowId === undefined ? current : policy.kindValue(rowId, columnId, current);
      const prepared = prepareCellValue(column, kindValue, raw, "paste", original);
      if (rowId === undefined) filled[field] = prepared.value;
      else edits.push({ rowId, columnId, value: prepared.value });
    });
    // A row no value went into would only be an empty row nobody asked for.
    if (created !== undefined && Object.keys(filled).length > 0) {
      added.push({ row: { ...created, ...filled }, created });
    }
  });
  if (edits.length === 0 && added.length === 0) {
    return skippedReadOnly ? { ok: false, error: labels.grid.pasteReadOnly } : { ok: true };
  }
  const identified =
    added.length > 0 && newRows !== undefined ? newRows.identify(added) : undefined;
  if (identified?.ok === false) return identified;
  const written = identified === undefined ? write(edits) : write(edits, identified.rows);
  return written ? { ok: true } : { ok: false, error: labels.grid.pasteConflict };
}
