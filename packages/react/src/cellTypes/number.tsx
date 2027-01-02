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
import { settingsOf } from "./settings.js";
import type { GridNumberSettings } from "../components/types.js";
import { plainText, type CellType, type ParsedText } from "./types.js";

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export const numberType: CellType = {
  valueKind: "number",
  parse: (text, column, source, labels) => {
    if (source === "editor" && text === "") return { ok: true, value: undefined };
    const { unit } = settingsOf<GridNumberSettings>(column);
    // "12 kg" in a column of kilograms.
    if (unit !== undefined && text.trim().toLowerCase().endsWith(unit.toLowerCase())) {
      text = text.trim().slice(0, -unit.length).trim();
      if (text === "") return { ok: false, message: labels.invalidNumber };
    }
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
  format: (value, column) => {
    if (!isNumber(value)) return value as ReactNode;
    const { unit, display, min, max } = settingsOf<GridNumberSettings>(column);
    const number =
      column?.format !== undefined
        ? formatNumber(value, column.format, column.locale)
        : String(value);
    const text = unit === undefined ? number : `${number} ${unit}`;
    if (display !== "bar") return text;
    const from = min ?? 0;
    const to = max ?? (column?.format?.style === "percent" ? 1 : 100);
    const share = to > from ? Math.max(0, Math.min(1, (value - from) / (to - from))) : 0;
    return (
      <span className="gridly-bar">
        <span className="gridly-bar-track" aria-hidden="true">
          <span className="gridly-bar-fill" style={{ width: `${share * 100}%` }} />
        </span>
        {text}
      </span>
    );
  },
  toText: (value, column) => {
    if (column?.format === undefined || !isNumber(value)) return plainText(value);
    const text = numberToText(value, column.locale);
    // "250,125" đồng would be in doubt when it is read back; a fourth digit says which it is.
    return wholeCurrency(column.format) && /[.,]\d{3}$/.test(text) ? `${text}0` : text;
  },
  validate: (value, column, labels) => {
    if (isNumber(value)) {
      const { min, max } = settingsOf<GridNumberSettings>(column);
      const show = (bound: number) =>
        column?.format === undefined
          ? String(bound)
          : formatNumber(bound, column.format, column.locale);
      if (min !== undefined && value < min) return labels.tooSmall(show(min));
      if (max !== undefined && value > max) return labels.tooLarge(show(max));
      return null;
    }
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
