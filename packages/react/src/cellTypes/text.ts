import type { ReactNode } from "react";
import { LongTextCellEditor, TextCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import { plainText, type CellType } from "./types.js";

export const textType: CellType = {
  valueKind: "text",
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
  format: (value) =>
    typeof value === "string" ? value.replace(/\s*\n\s*/g, " ") : (value as ReactNode),
  Editor: LongTextCellEditor,
};
