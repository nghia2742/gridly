import { choiceKind } from "../cellTypes/choiceKind.js";
import { fileNames } from "../cellTypes/files.js";
import { settingsOf } from "../cellTypes/settings.js";
import type {
  GridCheckboxSettings,
  GridDateSettings,
  GridNumberSettings,
} from "../components/types.js";
import { defaultLabels } from "../labels.js";
import { isDate, isDateTime, formatDate } from "../cellTypes/dateText.js";
import { cellTypeOf } from "../cellTypes/index.js";
import { numberFormatter } from "../cellTypes/numberFormat.js";
import type { GridColumnDef, GridColumnMeta } from "../components/types.js";
import { normalizeOptions } from "../editing/options.js";

/**
 * How find and replace read the cells of a column as text: the labels of the chosen options,
 * else the text copying the cell gives, which is what Replace edits. The only place, with
 * `replace.ts`, that ties cell types to find. Returns a reader, so work per column is done once.
 */
export function cellTextReader(column: GridColumnMeta): (value: unknown) => string {
  if (choiceKind(column) !== undefined) {
    const labels = new Map(
      normalizeOptions(column.options).map(({ value, label }) => [value as unknown, label]),
    );
    const read = (value: unknown) => labels.get(value) ?? plainText(value);
    return (value) => (Array.isArray(value) ? value.map(read).join(", ") : read(value));
  }
  // A checkbox shows no text, so there is none to find; a value that is not a boolean has some.
  if (column.editor === "checkbox") {
    const words = settingsOf<GridCheckboxSettings>(column).text;
    return (value) => {
      if (typeof value !== "boolean") return plainText(value);
      return (value ? words?.checked : words?.unchecked) ?? "";
    };
  }
  const { toText } = cellTypeOf(column);
  return column.editor === undefined && column.format === undefined
    ? plainText
    : (value) => (isOpaque(value) ? "" : toText(value, column));
}

export interface ShownText {
  read: (value: unknown) => string;
  /** Whether such a text can hold the typed one. It spares formatting 10,000 amounts for "Ann". */
  canHold?: (query: string) => boolean;
}

/**
 * The text a cell shows, for a column that shows another text than `cellTextReader` gives: a
 * formatted number, a date, and text on several lines. Undefined for the other columns, and for
 * one with its own `cell`, whose text is not known here.
 */
export function shownTextReader(column: GridColumnMeta): ShownText | undefined {
  if (hasOwnCell(column)) return undefined;
  const { editor, format, locale } = column;
  if (editor === "date" || editor === "datetime") {
    const isValid = editor === "date" ? isDate : isDateTime;
    const settings = settingsOf<GridDateSettings>(column);
    return {
      read: remembered((value) => (isValid(value) ? formatDate(value, locale, settings) : "")),
    };
  }
  if (editor === "file") return { read: (value) => fileNames(value) };
  if (editor === "time") {
    return { read: (value) => String(cellTypeOf(column).format(value, column, defaultLabels)) };
  }
  const { unit } = settingsOf<GridNumberSettings>(column);
  if (editor === "number" && unit !== undefined) {
    const show = format === undefined ? String : numberFormatter(format, locale);
    return { read: (value) => (Number.isFinite(value) ? `${show(value as number)} ${unit}` : "") };
  }
  if (editor === "longtext") {
    return {
      read: (value) => (typeof value === "string" ? value.replace(/\s*\n\s*/g, " ") : ""),
    };
  }
  if (format === undefined || (editor !== undefined && editor !== "number")) return undefined;
  const show = numberFormatter(format, locale);
  // Every digit, the separators, the sign and the symbol.
  const characters = new Set(lowerCase(show(-9_876_543_210.12)));
  return {
    read: (value) => (Number.isFinite(value) ? show(value as number) : ""),
    canHold: (query) => [...lowerCase(query)].every((character) => characters.has(character)),
  };
}

export function hasOwnCell(column: GridColumnMeta): boolean {
  return (column as GridColumnDef).cell !== undefined;
}

/** Without case, and with every kind of space as one. */
const lowerCase = (text: string) => text.toLowerCase().replace(/\s/g, " ");

/** Formatting a date is slow, and a column holds the same days again and again. */
function remembered(read: (value: unknown) => string): (value: unknown) => string {
  const texts = new Map<unknown, string>();
  return (value) => {
    let text = texts.get(value);
    if (text === undefined) {
      text = read(value);
      texts.set(value, text);
    }
    return text;
  };
}

/** An object without a text of its own shows something this cannot know. */
function isOpaque(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function plainText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null || isOpaque(value)) return "";
  return String(value);
}
