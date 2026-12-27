/**
 * The checks across rows: `unique` columns and `validateRows`. Both are read from the draft,
 * so nothing has to be cleared when a value goes back.
 *
 * `unique` keeps the rows of each value in a map per column, made on the first edit that needs
 * it, and moves only the edited rows in it afterwards.
 */
import type { GridColumnDef, GridColumnMeta } from "../components/types.js";
import { changedBetween, rowIndexOf, type ReadId, type RowIndex } from "../data/rowIndex.js";
import { isEmptyCell } from "../filter/isEmptyCell.js";
import type { Draft } from "./draft.js";
import type { GridCellError } from "./useGridForm.js";

/** A cell `validateRows` reports. */
export interface GridRowsIssue {
  rowId: string;
  columnId: string;
  message: string;
}

/** What `validateRows` receives beside the rows. */
export interface GridValidateRowsContext<TData> {
  /** The ID of one of the rows. */
  getRowId: (row: TData) => string;
  /** The IDs of the rows that were edited or added. */
  changedRowIds: ReadonlySet<string>;
}

/**
 * Checks rows against each other. `rows` is the draft without deleted rows. Return one entry
 * per wrong cell, or nothing.
 */
export type GridValidateRows<TData> = (
  rows: TData[],
  context: GridValidateRowsContext<TData>,
) => readonly GridRowsIssue[] | null | undefined | void;

/** One `unique` column, with the data fields its values are compared by. */
export interface UniqueRule {
  columnId: string;
  /** The columns of `within`, then the column itself. */
  columnIds: ReadonlySet<string>;
  fields: string[];
  message: string | undefined;
}

export function uniqueRules(columns: readonly GridColumnMeta[]): UniqueRule[] {
  const rules: UniqueRule[] = [];
  for (const column of columns) {
    const { unique } = column;
    if (unique === undefined || unique === false) continue;
    const options = unique === true ? {} : unique;
    const within = options.within ?? [];
    const fields = within.map((id) => {
      const other = columns.find((entry) => entry.id === id);
      if (other === undefined) {
        throw new Error(
          `Gridly: column ${JSON.stringify(column.id)} has unique.within ${JSON.stringify(id)}, ` +
            "but no column has that ID.",
        );
      }
      return other.accessorKey ?? other.id;
    });
    rules.push({
      columnId: column.id,
      columnIds: new Set([...within, column.id]),
      fields: [...fields, column.accessorKey ?? column.id],
      message: options.message,
    });
  }
  return rules;
}

/** What a value is compared as: itself when a map compares it right, else a text of its own. */
function valueKey(value: unknown): unknown {
  if (typeof value !== "object") return value;
  if (value instanceof Date) return `\u0000date:${value.getTime()}`;
  // Choices are the same in any order.
  if (Array.isArray(value)) return `\u0000list:${JSON.stringify(value.map(String).sort())}`;
  return `\u0000object:${JSON.stringify(value)}`;
}

/** The value of a cell as a map key; undefined for an empty cell, which is never compared. */
function cellKeyOf(row: unknown, field: string): unknown {
  const value = (row as Record<string, unknown>)[field];
  return isEmptyCell(value) ? undefined : valueKey(value);
}

/**
 * Positions of the rows by value: a map per `within` column, then by the column's own value one
 * number until a second row has it. Maps inside maps cost far less than one text per row.
 */
type Groups = Map<unknown, unknown>;
type Group = number | number[];

/** The map that holds the rows like this one; undefined when there is none or a cell is empty. */
function leafOf(
  groups: Groups,
  fields: readonly string[],
  row: unknown,
  make: boolean,
): Map<unknown, Group> | undefined {
  let map = groups;
  for (let level = 0; level < fields.length - 1; level += 1) {
    const key = cellKeyOf(row, fields[level]!);
    if (key === undefined) return undefined;
    let next = map.get(key) as Groups | undefined;
    if (next === undefined) {
      if (!make) return undefined;
      map.set(key, (next = new Map()));
    }
    map = next;
  }
  return map as Map<unknown, Group>;
}

/** The rows with the values of `row`, itself included. */
function groupOf(groups: Groups, fields: readonly string[], row: unknown): Group | undefined {
  const key = cellKeyOf(row, fields.at(-1)!);
  return key === undefined ? undefined : leafOf(groups, fields, row, false)?.get(key);
}

function add(groups: Groups, fields: readonly string[], row: unknown, at: number): void {
  const key = cellKeyOf(row, fields.at(-1)!);
  if (key === undefined) return;
  const leaf = leafOf(groups, fields, row, true);
  if (leaf === undefined) return;
  const group = leaf.get(key);
  if (group === undefined) leaf.set(key, at);
  else if (typeof group === "number") leaf.set(key, [group, at]);
  else group.push(at);
}

function remove(groups: Groups, fields: readonly string[], row: unknown, at: number): void {
  const key = cellKeyOf(row, fields.at(-1)!);
  if (key === undefined) return;
  const leaf = leafOf(groups, fields, row, false);
  if (leaf === undefined) return;
  const group = leaf.get(key);
  if (typeof group !== "object") {
    leaf.delete(key);
    return;
  }
  group.splice(group.indexOf(at), 1);
  if (group.length === 1) leaf.set(key, group[0]!);
}

const NONE: GridCellError[] = [];

export interface RowChecksInput<TData> {
  draft: Draft<TData>;
  columns: GridColumnDef<TData>[];
  rules: UniqueRule[];
  getRowId: ReadId<TData>;
  /** The message of a rule without one of its own. */
  duplicate: string;
  validateRows: GridValidateRows<TData> | undefined;
}

/** Keeps the maps of the `unique` columns, and the last answer. One per form. */
export class RowChecks<TData> {
  /** The rows the maps describe, and by which fields. */
  private unique?:
    | { data: readonly TData[]; signature: string; groups: (Groups | undefined)[] }
    | undefined;
  private last?: { key: unknown[]; errors: GridCellError[] };

  /** The errors in no particular order; the same array while the draft is the same. */
  read(input: RowChecksInput<TData>): GridCellError[] {
    const { draft, rules, duplicate, validateRows } = input;
    if (rules.length === 0 && validateRows === undefined) return NONE;
    const { base, data, ids } = draft.from;
    const signature = JSON.stringify(rules.map((rule) => [rule.columnId, rule.fields]));
    const messages = rules.map((rule) => rule.message ?? duplicate);
    const key = [data, base, ids, signature, JSON.stringify(messages), validateRows === undefined];
    if (this.last?.key.every((value, at) => value === key[at]) === true) return this.last.errors;
    this.follow(data, rules, signature);
    const clean = draft.changes.length + draft.addedIds.length + draft.deletedRows.length === 0;
    let errors = NONE;
    if (!clean) {
      const index = rowIndexOf(data, input.getRowId);
      const found = this.duplicates(draft, index, rules, signature, messages);
      if (validateRows !== undefined) reported(input, index, validateRows, found);
      if (found.length > 0) errors = found;
    }
    this.last = { key, errors };
    return errors;
  }

  /** Moves the edited rows in the maps; drops the maps when it is not known which they are. */
  private follow(data: readonly TData[], rules: UniqueRule[], signature: string): void {
    const kept = this.unique;
    if (kept === undefined || kept.data === data) {
      if (kept !== undefined && kept.signature !== signature) this.unique = undefined;
      return;
    }
    const touched = kept.signature === signature ? changedBetween(kept.data, data) : null;
    if (touched === null) {
      this.unique = undefined;
      return;
    }
    rules.forEach(({ fields }, rule) => {
      const groups = kept.groups[rule];
      if (groups === undefined) return;
      for (const at of touched) {
        const before = kept.data[at];
        const after = data[at];
        if (fields.every((field) => cellKeyOf(before, field) === cellKeyOf(after, field))) continue;
        remove(groups, fields, before, at);
        add(groups, fields, after, at);
      }
    });
    kept.data = data;
  }

  /** Every cell of each value that several rows have, when one of them was edited or added. */
  private duplicates(
    draft: Draft<TData>,
    index: RowIndex<TData>,
    rules: UniqueRule[],
    signature: string,
    messages: string[],
  ): GridCellError[] {
    const found: GridCellError[] = [];
    const { data } = draft.from;
    rules.forEach(({ columnId, columnIds, fields }, rule) => {
      const seen = new Set<number[]>();
      for (const row of draft.from.rows) {
        if (!row.added && !row.cells.some((cell) => columnIds.has(cell.columnId))) continue;
        // Nothing to compare, so no reason to make the maps.
        if (fields.some((field) => cellKeyOf(row.row, field) === undefined)) continue;
        this.unique ??= { data, signature, groups: [] };
        // Only the columns that were edited: each map reads every row.
        const groups = (this.unique.groups[rule] ??= groupsOf(data, rules[rule]!));
        const group = groupOf(groups, fields, row.row);
        if (typeof group !== "object" || seen.has(group)) continue;
        seen.add(group);
        for (const at of group) {
          // Also remembers the position, for whoever looks the error's row up.
          index.note(at);
          found.push({
            rowId: index.idAt(at),
            columnId,
            message: messages[rule]!,
            source: "validation",
          });
        }
      }
    });
    return found;
  }
}

function groupsOf<TData>(data: readonly TData[], { fields }: UniqueRule): Groups {
  const groups: Groups = new Map();
  for (let at = 0; at < data.length; at += 1) add(groups, fields, data[at], at);
  return groups;
}

/** Adds what `validateRows` says about cells that exist. */
function reported<TData>(
  { draft, columns, getRowId }: RowChecksInput<TData>,
  index: RowIndex<TData>,
  validateRows: GridValidateRows<TData>,
  found: GridCellError[],
): void {
  const rows = draft.from.data;
  let places: Map<TData, number> | undefined;
  const issues = validateRows(rows, {
    getRowId: (row) => {
      // Only a `getRowId` that asks for the position needs the rows mapped.
      if (getRowId.length === 1) return getRowId(row, 0);
      places ??= new Map(rows.map((each, at) => [each, at]));
      return getRowId(row, places.get(row) ?? -1);
    },
    changedRowIds: new Set(draft.from.rows.map((row) => row.id)),
  });
  if (!issues) return;
  const columnIds = new Set(columns.map((column) => column.id));
  for (const { rowId, columnId, message } of issues) {
    if (!columnIds.has(columnId)) continue;
    const at = index.indexOf(rowId);
    if (at === -1) continue;
    index.note(at);
    found.push({ rowId, columnId, message, source: "validation" });
  }
}
