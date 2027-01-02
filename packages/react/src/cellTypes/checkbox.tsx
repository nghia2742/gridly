import type { ReactNode } from "react";
import { parseBoolean } from "../editing/options.js";
import { CheckboxCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import { settingsOf } from "./settings.js";
import type { GridCheckboxSettings } from "../components/types.js";
import { plainText, type CellType } from "./types.js";

export const checkboxType: CellType = {
  valueKind: "boolean",
  parse: (text, column, _source, labels) => {
    const words = settingsOf<GridCheckboxSettings>(column).text;
    const typed = text.normalize("NFC").trim().toLowerCase();
    const value =
      words !== undefined && typed === words.checked.normalize("NFC").toLowerCase()
        ? true
        : words !== undefined && typed === words.unchecked.normalize("NFC").toLowerCase()
          ? false
          : parseBoolean(text);
    return value === undefined
      ? { ok: false, message: labels.invalidBoolean }
      : { ok: true, value };
  },
  format: (value, column, labels) => {
    const { display, text } = settingsOf<GridCheckboxSettings>(column);
    if (typeof value !== "boolean") return value as ReactNode;
    if (text !== undefined) return value ? text.checked : text.unchecked;
    return (
      <span
        className={display === "switch" ? "gridly-switch" : "gridly-checkbox"}
        role="img"
        aria-label={value ? labels.grid.checked : labels.grid.unchecked}
        data-checked={value ? "true" : "false"}
      />
    );
  },
  toText: (value, column) => {
    const { text } = settingsOf<GridCheckboxSettings>(column);
    if (text === undefined || typeof value !== "boolean") return plainText(value);
    return value ? text.checked : text.unchecked;
  },
  validate: (value, _column, labels) =>
    typeof value === "boolean" ? null : labels.invalidType("boolean", describeValue(value)),
  empty: () => false,
  Editor: CheckboxCellEditor,
  opensByTyping: () => false,
  togglesWithSpace: true,
  textIsUnread: false,
};
