import type { GridColumnMeta, GridEditorKind } from "../components/types.js";
import { cellTypeOf } from "../cellTypes/index.js";
import { defaultCellLabels, type CellLabels } from "../cellTypes/messages.js";
import { isEmptyCell } from "../filter/isEmptyCell.js";
import {
  cellKind,
  defaultColumnValidate,
  type EditorValidate,
} from "../components/columnValidate.js";

export type CellKind = GridEditorKind;

/** Where text to read comes from. */
export type TextParse =
  /** Typed in the built-in editor: empty text in a number cell means no value. */
  | "editor"
  /** Pasted or imported: empty text is not a number. */
  | "paste";

export type PreparedValue =
  | { ok: true; value: unknown }
  /**
   * `parse`: the text is not a value of the type, such as a number; `validate`: the column rejected the
   * value. `value` is what a form writes anyway: the parsed value, or the text
   * when it could not be parsed.
   */
  | { ok: false; reason: "parse" | "validate"; message: string; value: unknown };

/**
 * The value a cell's kind is inferred from: the current value, or in a form
 * the value in the original data, so a pasted "abc" does not turn a number
 * cell into text.
 */
export type KindValue = (rowId: string, columnId: string, current: unknown) => unknown;

/**
 * How an edit is read in a form. Invalid values are always kept and reported
 * as errors by the form, so the policy only says where the cell kind comes from.
 */
export interface EditPolicy {
  kindValue: KindValue;
}

/**
 * The validator of a column for the given kind: its own `validate`, then its
 * `schema`, then the default of the kind.
 */
function columnValidator(
  column: GridColumnMeta | undefined,
  kind: CellKind,
  row?: unknown,
  labels: CellLabels = defaultCellLabels,
): EditorValidate {
  const validate = column?.validate as
    ((value: unknown, row: unknown) => string | null) | undefined;
  if (validate === undefined) return defaultColumnValidate(kind, column, labels);
  return (value) => validate(value, rowWith(row, column, value));
}

/** The row as it will be once the cell holds `value`. */
function rowWith(row: unknown, column: GridColumnMeta | undefined, value: unknown): unknown {
  if (row == null || column === undefined) return row;
  const field = column.accessorKey ?? column.id;
  const record = row as Record<string, unknown>;
  return Object.is(record[field], value) ? row : { ...record, [field]: value };
}

/** Whether a form would call the cell empty: also with nothing but spaces in it. */
function isBlank(value: unknown): boolean {
  return isEmptyCell(typeof value === "string" ? value.trim() : value);
}

/**
 * Turns a proposed value into the value to write, or says why it cannot be
 * written. Every edit made in the grid is checked here first.
 *
 * `kindValue` is the value the cell kind is inferred from when the column has
 * no `editor`. `parse` reads text the way the cell type does; leave it out
 * for values that are written as they are (custom editors, cut, fill). `row` is the data of the
 * cell's row, for validators that read other cells.
 */
export function prepareCellValue(
  column: GridColumnMeta | undefined,
  kindValue: unknown,
  value: unknown,
  parse?: TextParse,
  row?: unknown,
  labels: CellLabels = defaultCellLabels,
): PreparedValue {
  let parsed = value;
  if (parse !== undefined && typeof value === "string") {
    const result = cellTypeOf(column, kindValue).parse?.(value, column, parse, labels);
    if (result?.ok !== false) {
      if (result !== undefined) parsed = result.value;
    } else if (column?.required !== undefined && isBlank(value)) {
      parsed = "";
    } else {
      return { ok: false, reason: "parse", message: result.message, value };
    }
  }
  if (column?.required !== undefined && isBlank(parsed)) {
    return column.required
      ? { ok: false, reason: "validate", message: labels.required, value: parsed }
      : { ok: true, value: parsed };
  }
  let message = columnValidator(column, cellKind(column, kindValue), row, labels)(parsed);
  // A cleared number editor reads as Delete and paste do; a column's own rule keeps its words.
  const cleared = parse === "editor" && value === "" && parsed === undefined;
  if (message !== null && cleared && !column?.validate && !column?.schema) {
    message = labels.invalidNumber;
  }
  return message === null
    ? { ok: true, value: parsed }
    : { ok: false, reason: "validate", message, value: parsed };
}

/**
 * Whether a column does not take an empty cell, for the mark in its header. A number in one of
 * `rows` makes it a number column. A rule that needs the row cannot say: no mark.
 */
export function rejectsEmpty(column: GridColumnMeta, rows: readonly unknown[]): boolean {
  if (column.required !== undefined) return column.required;
  const field = column.accessorKey ?? column.id;
  const sample = rows
    .map((row) => (row as Record<string, unknown>)[field])
    .find((value) => typeof value === "number");
  const type = cellTypeOf(column, sample);
  try {
    // What clearing the editor writes.
    const empty = type.valueKind === "number" ? undefined : type.empty();
    return !prepareCellValue(column, sample, empty).ok;
  } catch {
    return false;
  }
}
