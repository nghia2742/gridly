import type { ReactNode } from "react";
import { NumberCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import {
  formatNumber,
  losesDigits,
  numberToText,
  parseFormattedNumber,
  readsTwoWays,
  wholeCurrency,
} from "./numberFormat.js";
import { plainText, type CellType, type ParsedText } from "./types.js";

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export const numberType: CellType = {
  valueKind: "number",
  parse: (text, column, source, labels) => {
    if (source === "editor" && text === "") return { ok: true, value: undefined };
    const exact = (value: number): ParsedText =>
      source === "paste" && losesDigits(text, value)
        ? { ok: false, message: labels.tooManyDigits }
        : { ok: true, value };
    if (column?.format !== undefined) {
      const value = parseFormattedNumber(text, column.format, column.locale, source === "editor");
      return value === undefined ? { ok: false, message: labels.invalidNumber } : exact(value);
    }
    const value = Number(text);
    // Number("") and Number(" ") are 0, so blank text needs its own check.
    if ((source === "paste" && text.trim() === "") || Number.isNaN(value)) {
      return { ok: false, message: labels.invalidNumber };
    }
    return exact(value);
  },
  format: (value, column) =>
    column?.format !== undefined && isNumber(value)
      ? formatNumber(value, column.format, column.locale)
      : (value as ReactNode),
  toText: (value, column) => {
    if (column?.format === undefined || !isNumber(value)) return plainText(value);
    const text = numberToText(value, column.locale);
    // "250,125" đồng would be in doubt when it is read back; a fourth digit says which it is.
    return wholeCurrency(column.format) && /[.,]\d{3}$/.test(text) ? `${text}0` : text;
  },
  validate: (value, column, labels) => {
    if (isNumber(value)) return null;
    // A paste keeps such a text instead of guessing.
    return typeof value === "string" &&
      column?.format !== undefined &&
      readsTwoWays(value, column.format, column.locale)
      ? labels.ambiguousNumber
      : labels.invalidType("number", describeValue(value));
  },
  empty: () => "",
  Editor: NumberCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: true,
};
