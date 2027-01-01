/**
 * What follows from the original rows and the draft, by comparing them. After an edit of cells
 * only the edited rows are compared again; anything else passes over all rows once.
 */
import { createRowDiff } from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import type { GridColumnDef } from "../components/types.js";
import { changedBetween, rowIndexOf, type ReadId, type RowIndex } from "../data/rowIndex.js";
import { toCoreColumns } from "../data/writeCells.js";
import { prepareCellValue } from "../editing/cellValue.js";
import type { GridLabels } from "../labels.js";
import type { GridCellChange, GridCellError } from "./useGridForm.js";

/** A cell the form validates. */
export interface CheckedCell extends GridCellChange {
  /** In an added row: the value it was created with. Only the column's own rules look at it. */
  untouched?: boolean;
  /** Its async check has a result. */
  answered?: boolean;
}

/** One row that is not as it was in the original data. */
interface RowDraft<TData> {
  /** Its position in `data`. */
  index: number;
  id: string;
  row: TData;
  added: boolean;
  /** The changed cells, or the cells of an added row that need a look; in column order. */
  cells: CheckedCell[];
  /** Validation errors of the row, in column order. */
  errors: GridCellError[];
}

export interface Draft<TData> {
  changes: GridCellChange[];
  addedRows: TData[];
  addedIds: string[];
  deletedRows: TData[];
  deletedIds: string[];
  /** The changed cells, and the cells of added rows that need a look. */
  checked: CheckedCell[];
  lookup: Lookup<TData>;
  syncErrors: GridCellError[];
  /** What the draft was read from, to read the next one from it. */
  from: Source<TData> & {
    /** The changed and added rows, in data order. */
    rows: RowDraft<TData>[];
    ids: object;
    baseIds: object;
  };
}

interface Source<TData> {
  base: TData[];
  data: TData[];
  created: ReadonlyMap<string, TData>;
  columns: GridColumnDef<TData>[];
  labels: GridLabels["cells"];
}

export type Lookup<TData> = ReturnType<typeof cellLookup<TData>>;

/**
 * The draft of `data` over `base`. `previous` only saves work: it is used when `data` was made
 * from its data by edits of cells, and everything else is the same.
 */
export function readDraft<TData>(
  { base, data, created }: Pick<Source<TData>, "base" | "data" | "created">,
  columns: GridColumnDef<TData>[],
  getRowId: ReadId<TData>,
  labels: GridLabels["cells"],
  previous?: Draft<TData>,
): Draft<TData> {
  const baseIndex = rowIndexOf(base, getRowId);
  const index = rowIndexOf(data, getRowId);
  const source = { base, data, created, columns, labels };
  const read = rowReader(source, index, baseIndex);
  const last = previous?.from;
  if (
    previous !== undefined &&
    last !== undefined &&
    last.base === base &&
    last.created === created &&
    last.columns === columns &&
    last.labels === labels &&
    last.ids === index.identity &&
    last.baseIds === baseIndex.identity
  ) {
    const touched = changedBetween(last.data, data);
    if (touched !== null) {
      return touched.length === 0 ? previous : update(previous, source, index, read, touched);
    }
  }

  const rows: RowDraft<TData>[] = [];
  const addedRows: TData[] = [];
  const addedIds: string[] = [];
  const deletedRows: TData[] = [];
  const deletedIds: string[] = [];
  if (base !== data) {
    const kept = new Uint8Array(base.length);
    // How far rows stand from where they were, after rows above were added or deleted.
    let shift = 0;
    for (let at = 0; at < data.length; at += 1) {
      // The same object in the same place: nothing to read.
      if (data[at] === base[at]) {
        kept[at] = 1;
        continue;
      }
      const id = index.idAt(at);
      const near = at + shift;
      // Tried before a lookup, which for a large table first maps every ID.
      const next = near + 1 < base.length && baseIndex.idAt(near + 1) === id ? near + 1 : -1;
      const original = next === -1 ? baseIndex.indexOf(id, near) : next;
      if (original === -1) shift -= 1;
      else {
        shift = original - at;
        kept[original] = 1;
      }
      const entry = read(at, original);
      if (entry === null) continue;
      index.note(at);
      rows.push(entry);
      if (entry.added) {
        addedRows.push(entry.row);
        addedIds.push(entry.id);
      }
    }
    for (let at = 0; at < base.length; at += 1) {
      if (kept[at] === 1 || index.indexOf(baseIndex.idAt(at)) !== -1) continue;
      deletedRows.push(base[at]!);
      deletedIds.push(baseIndex.idAt(at));
    }
  }
  const changes = cellsOf(rows, false);
  return {
    changes,
    addedRows,
    addedIds,
    deletedRows,
    deletedIds,
    checked: addedIds.length === 0 ? changes : changes.concat(cellsOf(rows, true)),
    lookup: cellLookup(index, columns),
    syncErrors: errorsOf(rows),
    from: { ...source, rows, ids: index.identity, baseIds: baseIndex.identity },
  };
}

/** Whether a cell of a kept row differs from its original. */
export function isChangedCell<TData>(draft: Draft<TData>, rowId: string, columnId: string) {
  const row = draftRow(draft, rowId);
  return row?.added === false && row.cells.some((cell) => cell.columnId === columnId);
}

/** Whether the form validates the cell: changed, or of an added row that needs a look. */
export function isCheckedCell<TData>(draft: Draft<TData>, rowId: string, columnId: string) {
  return draftRow(draft, rowId)?.cells.some((cell) => cell.columnId === columnId) === true;
}

/** Looks up one row of the changed ones, which are in data order. */
function draftRow<TData>({ from, lookup }: Draft<TData>, rowId: string) {
  const at = lookup.positionOf(rowId);
  let low = 0;
  let high = from.rows.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const row = from.rows[middle]!;
    if (row.index < at) low = middle + 1;
    else if (row.index > at) high = middle - 1;
    else return row;
  }
  return undefined;
}

/** The draft of one row, or null for a row that is as it was. */
function rowReader<TData>(
  { data, created, columns, labels }: Source<TData>,
  index: RowIndex<TData>,
  baseIndex: RowIndex<TData>,
) {
  const diff = createRowDiff(toCoreColumns(columns));
  const validate = rowValidator(columns, labels);
  return (at: number, original: number): RowDraft<TData> | null => {
    const row = data[at]!;
    const added = original === -1;
    if (!added && row === baseIndex.data[original]) return null;
    const id = index.idAt(at);
    const cells: CheckedCell[] = added
      ? addedCells(id, row, created.get(id), columns)
      : diff(id, baseIndex.data[original], row).map(({ address, previous, next }) => ({
          ...address,
          previous,
          next,
        }));
    if (!added && cells.length === 0) return null;
    return { index: at, id, row, added, cells, errors: validate(id, row, cells) };
  };
}

/** The cells of the added rows, or of the others, one list in data order. */
function cellsOf<TData>(rows: RowDraft<TData>[], added: boolean): CheckedCell[] {
  const cells: CheckedCell[] = [];
  for (const row of rows) {
    if (row.added === added) for (const cell of row.cells) cells.push(cell);
  }
  return cells;
}

function errorsOf<TData>(rows: RowDraft<TData>[]): GridCellError[] {
  const errors: GridCellError[] = [];
  for (const row of rows) for (const error of row.errors) errors.push(error);
  return errors;
}

/** `previous` with the rows at `touched` read again. Cell edits add and delete no rows. */
function update<TData>(
  previous: Draft<TData>,
  source: Source<TData>,
  index: RowIndex<TData>,
  read: ReturnType<typeof rowReader<TData>>,
  touched: number[],
): Draft<TData> {
  const baseIndex = rowIndexOf(source.base, index.getRowId);
  const before = previous.from.rows;
  const rows: RowDraft<TData>[] = [];
  let changed = false;
  let added = false;
  let failed = false;
  let kept = 0;
  for (const at of touched) {
    while (kept < before.length && before[kept]!.index < at) rows.push(before[kept++]!);
    const old = before[kept]?.index === at ? before[kept++] : undefined;
    const entry = read(at, baseIndex.indexOf(index.idAt(at), at));
    if (entry !== null) {
      index.note(at);
      rows.push(entry);
    }
    if ((entry ?? old)?.added === true) added = true;
    else if (entry !== null || old !== undefined) changed = true;
    if ((entry?.errors.length ?? 0) + (old?.errors.length ?? 0) > 0) failed = true;
  }
  while (kept < before.length) rows.push(before[kept++]!);

  const changes = changed ? cellsOf(rows, false) : previous.changes;
  const addedRows = added ? rows.filter((row) => row.added).map((row) => row.row) : null;
  const { addedIds } = previous;
  return {
    changes,
    addedRows: addedRows ?? previous.addedRows,
    addedIds,
    deletedRows: previous.deletedRows,
    deletedIds: previous.deletedIds,
    checked:
      !changed && !added
        ? previous.checked
        : addedIds.length === 0
          ? changes
          : changes.concat(cellsOf(rows, true)),
    lookup: cellLookup(index, source.columns),
    syncErrors: failed ? errorsOf(rows) : previous.syncErrors,
    from: { ...source, rows, ids: index.identity, baseIds: baseIndex.identity },
  };
}

/** The cells of an added row that have a rule of their own or were filled in since. */
function addedCells<TData>(
  rowId: string,
  row: TData,
  created: TData | undefined,
  columns: GridColumnDef<TData>[],
): CheckedCell[] {
  return columns.flatMap((column): CheckedCell[] => {
    const field = column.accessorKey ?? column.id;
    const next = (row as Record<string, unknown>)[field];
    const previous = ((created ?? row) as Record<string, unknown>)[field];
    const untouched = Object.is(previous, next);
    if (untouched && !checksEmpty(column) && column.validateAsync === undefined) return [];
    return [{ rowId, columnId: column.id, previous, next, untouched }];
  });
}

function hasRule<TData>(column: GridColumnDef<TData> | undefined): boolean {
  return column?.validate !== undefined || column?.schema !== undefined;
}

/** Whether the column itself says what an empty cell means. */
function checksEmpty<TData>(column: GridColumnDef<TData> | undefined): boolean {
  return hasRule(column) || column?.required === true;
}

/**
 * Changed cells of a row that fail the column's own validation, and the other cells of
 * that row whose validator reads the row: a new start date can make an
 * untouched end date wrong.
 */
function rowValidator<TData>(columns: GridColumnDef<TData>[], labels: GridLabels["cells"]) {
  const byId = new Map(columns.map((column, place) => [column.id, { column, place }]));
  const readsRow = columns.filter((column) => (column.validate?.length ?? 0) > 1);
  const placeOf = (error: GridCellError) => byId.get(error.columnId)?.place ?? columns.length;
  return (rowId: string, row: TData, cells: CheckedCell[]): GridCellError[] => {
    const found: GridCellError[] = [];
    if (cells.length === 0) return found;
    const check = (columnId: string, original: unknown, value: unknown) => {
      const column = byId.get(columnId)?.column;
      // Text left in a number or date cell is reported as the value it failed to be.
      const type = cellTypeOf(column, original);
      const asText = typeof value === "string" && type.textIsUnread;
      const parse = asText ? "paste" : undefined;
      const prepared = prepareCellValue(column, original, value, parse, row, labels);
      // Text that could be read but was not, such as "1 Feb 2026" from a custom editor, is no
      // value either, unless the cell came with it. The rule of a plain number column may accept
      // text: it always could.
      const isOwnMatter = hasRule(column) && type.valueKind === "number" && !column?.format;
      const wasRead = Object.is(prepared.value, value) || Object.is(original, value);
      // A cleared number editor that closed on leaving it saved no value.
      const cleared = value === undefined && type.valueKind === "number" && !checksEmpty(column);
      const message = !prepared.ok
        ? cleared
          ? labels.invalidNumber
          : prepared.message
        : asText && !wasRead && !isOwnMatter
          ? type.validate(value, column, labels)
          : null;
      if (message !== null) found.push({ rowId, columnId, message, source: "validation" });
    };
    for (const { columnId, previous, next, untouched } of cells) {
      // Without a rule, a cell nobody filled in is not an error: `createRow` may leave it out.
      if (untouched === true && !checksEmpty(byId.get(columnId)?.column)) continue;
      check(columnId, previous, next);
    }
    if (readsRow.length === 0) return found;
    const changed = new Set(cells.map((cell) => cell.columnId));
    for (const column of readsRow) {
      if (changed.has(column.id)) continue;
      const value = (row as Record<string, unknown>)[column.accessorKey ?? column.id];
      check(column.id, value, value);
    }
    return found.sort((a, b) => placeOf(a) - placeOf(b));
  };
}

/** Reads cells of the rows by ID, and orders cells as the rows and columns are. */
function cellLookup<TData>(index: RowIndex<TData>, columns: GridColumnDef<TData>[]) {
  let fields: Map<string, { field: string; place: number }> | undefined;
  const columnOf = (columnId: string) => {
    fields ??= new Map(
      columns.map((column, place) => [
        column.id,
        { field: column.accessorKey ?? column.id, place },
      ]),
    );
    return fields.get(columnId);
  };
  const rowOf = (rowId: string): TData | undefined => {
    const at = index.indexOf(rowId);
    return at === -1 ? undefined : index.rowAt(at);
  };
  const position = (cell: { rowId: string; columnId: string }) => {
    const at = index.indexOf(cell.rowId);
    return (
      (at === -1 ? index.count : at) * (columns.length + 1) +
      (columnOf(cell.columnId)?.place ?? columns.length)
    );
  };
  return {
    valueOf: (rowId: string, columnId: string): unknown => {
      const field = columnOf(columnId)?.field;
      const row = rowOf(rowId) as Record<string, unknown> | undefined;
      return field === undefined ? undefined : row?.[field];
    },
    rowOf,
    positionOf: (rowId: string): number => index.indexOf(rowId),
    compare: (a: { rowId: string; columnId: string }, b: { rowId: string; columnId: string }) =>
      position(a) - position(b),
  };
}
