import { Fragment } from "react";
import { parseCsv, serializeCsv } from "@niano/gridly-core";
import type { GridColumnMeta } from "../components/types.js";
import { normalizeOptions, optionLabel, parseOption, sameChoices } from "../editing/options.js";
import { isEmptyCell } from "../filter/isEmptyCell.js";
import { settingsOf } from "./settings.js";
import type { GridChoiceSettings } from "../components/types.js";
import { MultiSelectCellEditor } from "./editors.js";
import { describeValue } from "./messages.js";
import { choiceLabel } from "./tags.js";
import { plainText, type CellType } from "./types.js";

function labelsOf(value: unknown, column: GridColumnMeta | undefined): string {
  if (!Array.isArray(value)) return plainText(value);
  const options = normalizeOptions(column?.options);
  return value.map((entry) => optionLabel(options, entry)).join(", ");
}

/** Several options of one list, held as an array of their values. */
export const multiSelectType: CellType = {
  valueKind: "list",
  // One line of comma-separated values or labels, quoted as in CSV where they hold a comma.
  parse: (text, column) => {
    const options = normalizeOptions(column?.options);
    const isOption = (value: unknown) => options.some((option) => option.value === value);
    const values = parseCsv(text)
      .flat()
      .map((entry) => entry.trim())
      .filter((entry) => entry !== "")
      .map((entry) => parseOption(options, entry));
    if (!values.every(isOption)) {
      // One label with a comma in it, such as "Paris, France".
      const whole = parseOption(options, text);
      if (isOption(whole)) return { ok: true, value: [whole] };
    }
    return { ok: true, value: [...new Set(values)] };
  },
  format: (value, column) => {
    const options = normalizeOptions(column?.options);
    if (
      !Array.isArray(value) ||
      !options.some((option) => option.color !== undefined || option.face !== undefined)
    ) {
      return labelsOf(value, column);
    }
    return value.map((entry, index) => (
      // A comma between them, for a screen reader and for a stylesheet without tags.
      <Fragment key={index}>
        {index > 0 ? <span className="gridly-tag-comma">, </span> : null}
        {choiceLabel(
          options.find((option) => option.value === entry),
          entry,
        )}
      </Fragment>
    ));
  },
  toText: (value) =>
    Array.isArray(value) ? serializeCsv([value.map(plainText)]) : plainText(value),
  validate: (value, column, labels) => {
    if (value === "" || value == null) return null;
    if (!Array.isArray(value)) return labels.invalidType("array", describeValue(value));
    const options = normalizeOptions(column?.options);
    const { allowNew } = settingsOf<GridChoiceSettings>(column);
    const unknown = value.find(
      (entry) =>
        !(allowNew === true && typeof entry === "string") &&
        !options.some((option) => option.value === entry),
    );
    return unknown === undefined ? null : labels.unknownOption(plainText(unknown));
  },
  empty: () => [],
  // Every way to hold no choice is the same, so clearing an empty cell changes nothing.
  equals: (a, b) => sameChoices(a, b) || (isEmptyCell(a) && isEmptyCell(b)),
  sortText: labelsOf,
  Editor: MultiSelectCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: false,
};
