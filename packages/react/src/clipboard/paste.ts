import { parseTsv, type BatchCellEdit } from "@niano/gridly-core";
import { isCellEditable } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import type { NewRow, WriteCellsAndRows } from "../data/writeCells.js";
import type { RowView } from "../rowModel/view.js";
import { prepareCellValue, type EditPolicy } from "../editing/cellValue.js";
import { defaultLabels, type GridLabels } from "../labels.js";
import { cellTypeOf } from "../cellTypes/index.js";
import { copiedNumbers } from "./copied.js";
import { fillMerged } from "./merged.js";
import { notationDoubt } from "../cellTypes/numberFormat.js";
import { finish } from "../rowModel/sort.js";

export interface PasteOrders {
  /** The rows in display order, on all pages. */
  rows: Pick<RowView, "count" | "idAt" | "rowAt" | "positionOf"> & Partial<Pick<RowView, "note">>;
  columnIds: string[];
}

export interface PasteResult {
  ok: boolean;
  error?: string;
  /** The first pasted row named the columns, and was left out. */
  skippedHeader?: boolean;
  /** Cells that took the value of the merged cell they were copied from. */
  filled?: number;
  /** What of the block went nowhere. */
  droppedRows?: number;
  droppedColumns?: number;
  readOnlyCells?: number;
}

const named = (text: string) => text.normalize("NFC").trim().toLowerCase();

/** Whether every pasted text of a row is the name of the column it would go into. */
function isHeader(cells: readonly string[], columns: (GridColumnMeta | undefined)[]): boolean {
  return cells.every((text, j) => {
    const column = columns[j] as (GridColumnMeta & { header?: unknown }) | undefined;
    if (column === undefined) return false;
    return [column.header, column.id].some(
      (name) => typeof name === "string" && name !== "" && named(name) === named(text),
    );
  });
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

interface PastedCell {
  text: string;
  /** The number it was copied from, when a grid on this page copied it. */
  number?: number | undefined;
}

/**
 * The text to read for a cell. A copied number is written the way this column reads it: "1,234"
 * from a German column is 1.234, and not 1234, in an English one.
 */
function textFor(cell: PastedCell, column: GridColumnMeta | undefined, kindValue: unknown): string {
  if (cell.number === undefined) return cell.text;
  const type = cellTypeOf(column, kindValue);
  return type.valueKind === "number" ? type.toText(cell.number, column) : cell.text;
}

/**
 * Repeats the pasted block over the selected range when the range is an exact
 * multiple of it, as spreadsheets do: one value fills the whole selection. Any
 * other range gets the block once.
 */
function tile(matrix: PastedCell[][], area: PasteArea | undefined): PastedCell[][] {
  const height = matrix.length;
  // No spread into a call, here or below: a large block overflows the stack.
  const width = matrix.reduce((max, row) => Math.max(max, row.length), 0);
  if (area === undefined || width === 0) return matrix;
  if (area.rows % height !== 0 || area.columns % width !== 0) return matrix;
  if (area.rows === height && area.columns === width) return matrix;
  return Array.from({ length: area.rows }, (_, row) =>
    Array.from(
      { length: area.columns },
      (_, column) => matrix[row % height]?.[column % width] ?? { text: "" },
    ),
  );
}

/** About how many cells a paste reads between two pauses. */
const PAUSE = 2000;

/**
 * Multi-cell paste (GRID-018): maps a parsed TSV matrix onto target cells
 * starting at the anchor, repeats it over a larger selection it fits into, skips
 * read-only cells, converts every pasted value, clips at grid edges without
 * wrapping (or, with `newRows`, adds the rows that are missing at the end), keeps invalid values (the form reports them as errors),
 * and records the whole paste with one `write` call, so it is one undo step.
 */
export function pasteTsv<TData>(deps: PasteDeps<TData>): PasteResult {
  return finish(pasteSteps(deps));
}

interface PasteDeps<TData> {
  tsv: string;
  anchor: { rowId: string; columnId: string };
  /** The selected range that starts at the anchor. */
  area?: PasteArea | undefined;
  orders: PasteOrders;
  columns: readonly GridColumnMeta[];
  write: WriteCellsAndRows<TData>;
  policy: EditPolicy;
  labels?: GridLabels;
  /** The HTML that came with the text, which says where cells were merged. */
  html?: string | undefined;
  newRows?: PasteNewRows<TData> | undefined;
  /** Index after which rows are not loaded: a block that reaches past it is refused, not clipped. */
  lastRow?: number | undefined;
}

/**
 * `pasteTsv` in steps, each giving the share of the rows read, so that a large block can be
 * pasted without freezing the page. Nothing is written before the last step.
 */
export function* pasteSteps<TData>(
  deps: PasteDeps<TData>,
): Generator<number, PasteResult, undefined> {
  const { tsv, anchor, area, orders, columns, write, policy, newRows } = deps;
  const labels = deps.labels ?? defaultLabels;
  const read = parseTsv(tsv);
  if (read.length === 0) return { ok: true };
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const anchorRow = orders.rows.positionOf(anchor.rowId);
  const anchorColumn = orders.columnIds.indexOf(anchor.columnId);
  if (anchorRow === -1 || anchorColumn === -1) {
    return { ok: false, error: labels.grid.pasteHidden };
  }
  const merged =
    deps.html === undefined ? { matrix: read, filled: 0 } : fillMerged(read, deps.html);
  const targets = (merged.matrix[0] ?? []).map((_, j) =>
    columnsById.get(orders.columnIds[anchorColumn + j] ?? ""),
  );
  // Only above other rows: one row of column names may well be what was meant.
  const skippedHeader = merged.matrix.length > 1 && isHeader(merged.matrix[0]!, targets);
  const numbers = copiedNumbers(tsv);
  const cellsRead = merged.matrix.map((row, i) =>
    row.map((text, j) => ({ text, number: numbers?.[i]?.[j] })),
  );
  const matrix = tile(skippedHeader ? cellsRead.slice(1) : cellsRead, area);
  let droppedRows = 0;
  let readOnlyCells = 0;
  const droppedColumns = Math.max(
    0,
    (matrix[0]?.length ?? 0) - (orders.columnIds.length - anchorColumn),
  );
  // Only what happened, so that a plain paste answers `{ ok: true }`.
  const done = () => ({
    ...(skippedHeader && { skippedHeader }),
    ...(merged.filled > 0 && { filled: merged.filled }),
    ...(droppedRows > 0 && { droppedRows }),
    ...(droppedColumns > 0 && { droppedColumns }),
    ...(readOnlyCells > 0 && { readOnlyCells }),
  });
  if (deps.lastRow !== undefined && anchorRow + matrix.length - 1 > deps.lastRow) {
    return { ok: false, error: labels.server.notLoaded };
  }
  const edits: BatchCellEdit[] = [];
  const added: { row: TData; created: TData }[] = [];
  /** The columns a value went into, of each added row. */
  const addedColumns: string[][] = [];
  // In a column with a `format`, one value in the other notation puts others in doubt.
  const doubts = (matrix[0] ?? []).map((_, j) => {
    const column = columnsById.get(orders.columnIds[anchorColumn + j] ?? "");
    if (column?.format === undefined) return undefined;
    const texts = matrix.flatMap((cells) =>
      cells[j]?.number === undefined ? [cells[j]?.text ?? ""] : [],
    );
    return notationDoubt(texts, column.format, column.locale);
  });
  let cellsSince = 0;
  for (const [i, cells] of matrix.entries()) {
    if (cellsSince >= PAUSE) {
      cellsSince = 0;
      yield i / matrix.length;
    }
    cellsSince += cells.length;
    const rowId = orders.rows.idAt(anchorRow + i);
    // Writing to the row finds it by its ID.
    orders.rows.note?.(anchorRow + i);
    if (rowId === undefined && newRows === undefined) {
      droppedRows += 1;
      continue;
    }
    const created = rowId === undefined ? newRows?.create() : undefined;
    const original = (rowId === undefined ? created : orders.rows.rowAt(anchorRow + i)) as
      Record<string, unknown> | undefined;
    const filled: Record<string, unknown> = {};
    const filledIn: string[] = [];
    cells.forEach((cell, j) => {
      const columnId = orders.columnIds[anchorColumn + j];
      if (columnId === undefined) return;
      const column = columnsById.get(columnId);
      if (!isCellEditable(column, original)) {
        readOnlyCells += 1;
        return;
      }
      // Convert every pasted value before the write; an invalid one is kept as it is.
      const field = column?.accessorKey ?? columnId;
      const current = original?.[field];
      const kindValue = rowId === undefined ? current : policy.kindValue(rowId, columnId, current);
      const text = textFor(cell, column, kindValue);
      // Kept as text, which the form reports: nothing is guessed.
      const prepared =
        cell.number === undefined && doubts[j]?.(text)
          ? { value: text }
          : prepareCellValue(column, kindValue, text, "paste", original);
      if (rowId === undefined) {
        filled[field] = prepared.value;
        filledIn.push(columnId);
      } else edits.push({ rowId, columnId, value: prepared.value });
    });
    // A row no value went into would only be an empty row nobody asked for.
    if (created !== undefined && Object.keys(filled).length > 0) {
      added.push({ row: { ...created, ...filled }, created });
      addedColumns.push(filledIn);
    }
  }
  if (edits.length === 0 && added.length === 0) {
    return readOnlyCells > 0
      ? { ok: false, error: labels.grid.pasteReadOnly }
      : { ok: true, ...done() };
  }
  const identified =
    added.length > 0 && newRows !== undefined ? newRows.identify(added) : undefined;
  if (identified?.ok === false) return identified;
  // A turn for the page before the write, which cannot pause.
  yield 1;
  const written =
    identified === undefined ? write(edits) : write(edits, identified.rows, addedColumns);
  return written ? { ok: true, ...done() } : { ok: false, error: labels.grid.pasteConflict };
}
