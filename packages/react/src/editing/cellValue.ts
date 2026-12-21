import type { GridColumnMeta, GridEditorKind } from "../components/types.js";
import { normalizeOptions, parseBoolean, parseOption } from "./options.js";
import {
  cellKind,
  defaultColumnValidate,
  type EditorValidate,
} from "../components/columnValidate.js";

export type CellKind = GridEditorKind;

/** How text typed or pasted into a number cell is read. */
export type TextParse =
  /** Typed in the built-in editor: empty text means no value. */
  | "editor"
  /** Pasted: empty text is not a number. */
  | "paste";

export type PreparedValue =
  | { ok: true; value: unknown }
  /**
   * `parse`: the text is not a number; `validate`: the column rejected the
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
export function columnValidator(
  column: GridColumnMeta | undefined,
  kind: CellKind,
): EditorValidate {
  return column?.validate ?? defaultColumnValidate(kind, column?.schema, column?.options);
}

/**
 * Turns a proposed value into the value to write, or says why it cannot be
 * written. Every edit made in the grid is checked here first.
 *
 * `kindValue` is the value the cell kind is inferred from when the column has
 * no `editor`. `parse` reads `value` as text for number, checkbox and select cells; leave it out
 * for values that are written as they are (custom editors, cut, fill).
 */
export function prepareCellValue(
  column: GridColumnMeta | undefined,
  kindValue: unknown,
  value: unknown,
  parse?: TextParse,
): PreparedValue {
  const kind = cellKind(column, kindValue);
  let parsed = value;
  if (parse !== undefined && kind === "number") {
    const text = value == null ? "" : String(value);
    if (parse === "editor" && text === "") {
      parsed = undefined;
    } else {
      const numeric = Number(text);
      // Number("") and Number(" ") are 0, so blank text needs its own check.
      if ((parse === "paste" && text.trim() === "") || Number.isNaN(numeric)) {
        return { ok: false, reason: "parse", message: "Invalid number", value };
      }
      parsed = numeric;
    }
  }
  if (parse !== undefined && typeof value === "string") {
    if (kind === "checkbox") {
      parsed = parseBoolean(value);
      if (parsed === undefined) {
        return { ok: false, reason: "parse", message: "Invalid boolean", value };
      }
    } else if (kind === "select") {
      // Text no option has is kept as it is; the validator rejects it.
      parsed = parseOption(normalizeOptions(column?.options), value);
    }
  }
  const message = columnValidator(column, kind)(parsed);
  return message === null
    ? { ok: true, value: parsed }
    : { ok: false, reason: "validate", message, value: parsed };
}
