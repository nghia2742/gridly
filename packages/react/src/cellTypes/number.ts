import type { ReactNode } from "react";
import { NumberCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import { plainText, type CellType } from "./types.js";

export const numberType: CellType = {
  valueKind: "number",
  parse: (text, _column, source, labels) => {
    if (source === "editor" && text === "") return { ok: true, value: undefined };
    const value = Number(text);
    // Number("") and Number(" ") are 0, so blank text needs its own check.
    if ((source === "paste" && text.trim() === "") || Number.isNaN(value)) {
      return { ok: false, message: labels.invalidNumber };
    }
    return { ok: true, value };
  },
  format: (value) => value as ReactNode,
  toText: plainText,
  validate: (value, _column, labels) =>
    typeof value === "number" && Number.isFinite(value)
      ? null
      : labels.invalidType("number", describeValue(value)),
  empty: () => "",
  Editor: NumberCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: true,
};
