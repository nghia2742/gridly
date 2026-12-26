import type { ReactNode } from "react";
import { TextCellEditor } from "./editors.js";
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
