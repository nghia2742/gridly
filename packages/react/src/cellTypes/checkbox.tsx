import type { ReactNode } from "react";
import { parseBoolean } from "../editing/options.js";
import { CheckboxCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import { plainText, type CellType } from "./types.js";

export const checkboxType: CellType = {
  valueKind: "boolean",
  parse: (text, _column, _source, labels) => {
    const value = parseBoolean(text);
    return value === undefined
      ? { ok: false, message: labels.invalidBoolean }
      : { ok: true, value };
  },
  format: (value, _column, labels) =>
    typeof value === "boolean" ? (
      <span
        className="gridly-checkbox"
        role="img"
        aria-label={value ? labels.grid.checked : labels.grid.unchecked}
        data-checked={value ? "true" : "false"}
      />
    ) : (
      (value as ReactNode)
    ),
  toText: plainText,
  validate: (value, _column, labels) =>
    typeof value === "boolean" ? null : labels.invalidType("boolean", describeValue(value)),
  empty: () => false,
  Editor: CheckboxCellEditor,
  opensByTyping: () => false,
  togglesWithSpace: true,
  textIsUnread: false,
};
