import type { ReactNode } from "react";
import { LongTextCellEditor, TextCellEditor } from "./editors.js";
import { describeValue, type CellLabels } from "./messages.js";
import { settingsOf } from "./settings.js";
import type { GridColumnMeta, GridTextSettings } from "../components/types.js";
import { plainText, type CellType } from "./types.js";

/** Spaces of every kind and characters that take no room. */
const EDGES =
  /^[\s\u200b-\u200f\u2060\ufeff]+|(?<![\s\u200b-\u200f\u2060\ufeff])[\s\u200b-\u200f\u2060\ufeff]+$/g;

function withCase(text: string, column: GridColumnMeta | undefined): string {
  const { case: to } = settingsOf<GridTextSettings>(column);
  const locale = column?.locale;
  if (to === "upper") return text.toLocaleUpperCase(locale);
  if (to === "lower") return text.toLocaleLowerCase(locale);
  if (to !== "capitalize") return text;
  return text.replace(
    /(^|[\s-])(\p{L})/gu,
    (_, before: string, letter: string) => before + letter.toLocaleUpperCase(locale),
  );
}

function tooLong(
  value: string,
  column: GridColumnMeta | undefined,
  labels: CellLabels,
): string | null {
  const { maxLength } = settingsOf<GridTextSettings>(column);
  // By characters, not by the halves some emoji are made of.
  return maxLength !== undefined && [...value].length > maxLength
    ? labels.tooLong(maxLength)
    : null;
}

export const textType: CellType = {
  valueKind: "text",
  parse: (text, column, source) => ({
    ok: true,
    value: withCase(
      source === "paste" && column?.trim !== false ? text.replace(EDGES, "") : text,
      column,
    ),
  }),
  format: (value) => value as ReactNode,
  toText: plainText,
  validate: (value, column, labels) => {
    if (typeof value !== "string") return labels.invalidType("string", describeValue(value));
    return tooLong(value, column, labels);
  },
  empty: () => "",
  Editor: TextCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: false,
};

/** Text with line breaks. The cell shows it on one line; the editor floats over the grid. */
export const longTextType: CellType = {
  ...textType,
  // Its spaces and line breaks may be meant.
  parse: (text) => ({ ok: true, value: text }),
  format: (value) =>
    typeof value === "string" ? value.replace(/\s*\n\s*/g, " ") : (value as ReactNode),
  Editor: LongTextCellEditor,
};
