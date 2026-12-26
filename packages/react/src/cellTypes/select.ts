import { normalizeOptions, optionLabel, parseOption } from "../editing/options.js";
import { SelectCellEditor } from "./editors.js";
import { plainText, type CellType } from "./types.js";

export const selectType: CellType = {
  valueKind: "list",
  // Text no option has is kept as it is; `validate` rejects it.
  parse: (text, column) => ({
    ok: true,
    value: parseOption(normalizeOptions(column?.options), text),
  }),
  format: (value, column) => optionLabel(normalizeOptions(column?.options), value),
  toText: plainText,
  validate: (value, column, labels) => {
    if (value === "" || value == null) return null;
    const options = normalizeOptions(column?.options);
    if (options.some((option) => option.value === value)) return null;
    return labels.invalidOption(options.map((option) => String(option.value)));
  },
  empty: () => "",
  Editor: SelectCellEditor,
  // A native drop-down has no text to type into.
  opensByTyping: () => false,
  togglesWithSpace: false,
  textIsUnread: false,
};
