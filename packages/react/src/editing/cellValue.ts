import type { GridColumnMeta } from "../components/types.js";
import {
  cellKind,
  defaultColumnValidate,
  type EditorValidate,
} from "../components/columnValidate.js";

export type CellKind = "text" | "number";

/** How text typed or pasted into a number cell is read. */
export type TextParse =
  /** Typed in the built-in editor: empty text means no value. */
  | "editor"
  /** Pasted: empty text is not a number. */
  | "paste";

export type PreparedValue =
  | { ok: true; value: unknown }
  /** `parse`: the text is not a number; `validate`: the column rejected the value. */
  | { ok: false; reason: "parse" | "validate"; message: string };

/**
 * The validator of a column for the given kind: its own `validate`, then its
 * `schema`, then the default of the kind.
 */
export function columnValidator(
  column: GridColumnMeta | undefined,
  kind: CellKind,
): EditorValidate {
  return column?.validate ?? defaultColumnValidate(kind, column?.schema);
}

/**
 * Turns a proposed value into the value to write, or says why it cannot be
 * written. Every edit made in the grid is checked here first.
 *
 * `kindValue` is the value the cell kind is inferred from when the column has
 * no `editor`. `parse` reads `value` as text for number cells; leave it out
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
        return { ok: false, reason: "parse", message: "Invalid number" };
      }
      parsed = numeric;
    }
  }
  const message = columnValidator(column, kind)(parsed);
  return message === null
    ? { ok: true, value: parsed }
    : { ok: false, reason: "validate", message };
}
