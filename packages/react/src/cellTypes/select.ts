import { normalizeOptions, parseOption } from "../editing/options.js";
import { settingsOf } from "./settings.js";
import type { GridChoiceSettings } from "../components/types.js";
import { SelectCellEditor } from "./editors.js";
import { choiceLabel } from "./tags.js";
import { plainText, type CellType } from "./types.js";

export const selectType: CellType = {
  valueKind: "list",
  // Text no option has is kept as it is; `validate` rejects it.
  parse: (text, column) => ({
    ok: true,
    value: parseOption(normalizeOptions(column?.options), text),
  }),
  format: (value, column) =>
    choiceLabel(
      normalizeOptions(column?.options).find((option) => option.value === value),
      value,
    ),
  toText: plainText,
  validate: (value, column, labels) => {
    if (value === "" || value == null) return null;
    if (settingsOf<GridChoiceSettings>(column).allowNew === true && typeof value === "string") {
      return null;
    }
    const options = normalizeOptions(column?.options);
    if (options.some((option) => option.value === value)) return null;
    // A long list would make an endless message.
    if (column?.searchable === true) return labels.unknownOption(plainText(value));
    return labels.invalidOption(options.map((option) => String(option.value)));
  },
  empty: () => "",
  Editor: SelectCellEditor,
  // A native drop-down has no text to type into; the search field has.
  opensByTyping: (column) => column?.searchable === true,
  togglesWithSpace: false,
  textIsUnread: false,
};
