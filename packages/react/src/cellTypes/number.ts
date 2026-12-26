import type { ReactNode } from "react";
import { NumberCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import { formatNumber, numberToText, parseFormattedNumber } from "./numberFormat.js";
import { plainText, type CellType } from "./types.js";

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export const numberType: CellType = {
  valueKind: "number",
  parse: (text, column, source, labels) => {
    if (source === "editor" && text === "") return { ok: true, value: undefined };
    if (column?.format !== undefined) {
      const value = parseFormattedNumber(text, column.format, column.locale, source === "editor");
      return value === undefined
        ? { ok: false, message: labels.invalidNumber }
        : { ok: true, value };
    }
    const value = Number(text);
    // Number("") and Number(" ") are 0, so blank text needs its own check.
    if ((source === "paste" && text.trim() === "") || Number.isNaN(value)) {
      return { ok: false, message: labels.invalidNumber };
    }
    return { ok: true, value };
  },
  format: (value, column) =>
    column?.format !== undefined && isNumber(value)
      ? formatNumber(value, column.format, column.locale)
      : (value as ReactNode),
  toText: (value, column) =>
    column?.format !== undefined && isNumber(value)
      ? numberToText(value, column.locale)
      : plainText(value),
  validate: (value, _column, labels) =>
    isNumber(value) ? null : labels.invalidType("number", describeValue(value)),
  empty: () => "",
  Editor: NumberCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: true,
};
