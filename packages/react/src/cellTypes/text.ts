import type { ReactNode } from "react";
import { LongTextCellEditor, TextCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import { plainText, type CellType } from "./types.js";

/** Spaces of every kind and characters that take no room. */
const EDGES =
  /^[\s\u200b-\u200f\u2060\ufeff]+|(?<![\s\u200b-\u200f\u2060\ufeff])[\s\u200b-\u200f\u2060\ufeff]+$/g;

export const textType: CellType = {
  valueKind: "text",
  parse: (text, column, source) => ({
    ok: true,
    value: source === "paste" && column?.trim !== false ? text.replace(EDGES, "") : text,
  }),
  format: (value) => value as ReactNode,
  toText: plainText,
  validate: (value, _column, labels) =>
    typeof value === "string" ? null : labels.invalidType("string", describeValue(value)),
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
