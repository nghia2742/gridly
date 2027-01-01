import { DateCellEditor, DateTimeCellEditor } from "./editors.js";
import { formatDate, isDate, isDateTime, parseDate, parseDateTime } from "./dateText.js";
import { describeValue, type CellLabels } from "./messages.js";
import { plainText, type CellType, type ParsedText } from "./types.js";
import type { GridColumnMeta, GridDateSettings } from "../components/types.js";
import { settingsOf } from "./settings.js";

function dateLikeType(
  valueKind: "date" | "datetime",
  isValid: (value: unknown) => value is string,
  parse: (text: string, column: GridColumnMeta | undefined, labels: CellLabels) => ParsedText,
  Editor: CellType["Editor"],
): CellType {
  return {
    valueKind,
    parse: (text, column, _source, labels) => parse(text, column, labels),
    format: (value, column) =>
      isValid(value)
        ? formatDate(value, column?.locale, settingsOf<GridDateSettings>(column))
        : plainText(value),
    toText: plainText,
    validate: (value, column, labels) => {
      if (value === "" || value == null) return null;
      if (isValid(value)) {
        const settings = settingsOf<GridDateSettings>(column);
        const show = (bound: string) => formatDate(bound, column?.locale, settings);
        const { min, max } = settings;
        // Stored values compare as text; a day as `max` takes every time on it.
        if (min !== undefined && value < min) return labels.tooEarly(show(min));
        if (max !== undefined && value.slice(0, max.length) > max) {
          return labels.tooLate(show(max));
        }
        return null;
      }
      if (typeof value !== "string") return labels.invalidType("string", describeValue(value));
      // The same message as when the text was typed or pasted.
      const parsed = parse(value, column, labels);
      if (!parsed.ok) return parsed.message;
      return valueKind === "date" ? labels.invalidDate : labels.invalidDateTime;
    },
    empty: () => "",
    // Stored values sort as text, because the largest unit comes first. Empty cells come first.
    sortText: plainText,
    Editor,
    opensByTyping: () => true,
    togglesWithSpace: false,
    textIsUnread: true,
  };
}

/** A calendar day, held as `YYYY-MM-DD`. */
export const dateType = dateLikeType("date", isDate, parseDate, DateCellEditor);

/** A day and a time without a time zone, held as `YYYY-MM-DDTHH:mm`. */
export const dateTimeType = dateLikeType("datetime", isDateTime, parseDateTime, DateTimeCellEditor);
