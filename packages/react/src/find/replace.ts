import { entriesOf, fileName } from "../cellTypes/files.js";
import { choiceKind } from "../cellTypes/choiceKind.js";
import { parseCsv } from "@niano/gridly-core";
import { cellTypeOf } from "../cellTypes/index.js";
import type { GridColumnMeta } from "../components/types.js";
import { prepareCellValue } from "../editing/cellValue.js";
import { normalizeOptions, parseOption, type NormalizedOption } from "../editing/options.js";
import { cellTextReader } from "./cellText.js";
import { replaceMatches, type FindOptions } from "./matches.js";

export interface Replacement {
  query: string;
  /** Taken literally. */
  by: string;
  options: FindOptions;
}

/**
 * The value of a cell once its matches are replaced; undefined when nothing would change, as
 * when the match is only in what the cell shows, such as the "%" of 45%. The new text is read as
 * a paste is, so an invalid value is kept and the form reports it.
 *
 * `kindValue` says what kind of cell it is in a column without an `editor`.
 */
export function replaceInCell(
  column: GridColumnMeta,
  kindValue: unknown,
  value: unknown,
  { query, by, options }: Replacement,
  row: unknown,
): { value: unknown } | undefined {
  const readText = cellTextReader(column);
  const text = readText(value);
  // "false" is no text to edit; the words of a checkbox are.
  if (typeof value === "boolean" && (column.editor !== "checkbox" || text === "")) return undefined;
  const replaced = (from: string) => replaceMatches(from, query, by, options);
  const { equals = Object.is } = cellTypeOf(column, kindValue);

  let next: unknown;
  if (column.editor === "file" && Array.isArray(value) && !options.wholeCell) {
    // Each address by itself, so the files keep their names and sizes.
    next = entriesOf(value).map((file) => {
      const url = replaced(file.url);
      if (url === file.url) return file;
      return { ...file, url, name: file.name === fileName(file.url) ? fileName(url) : file.name };
    });
  } else if (choiceKind(column) === "many") {
    const choices = normalizeOptions(column.options);
    if (!Array.isArray(value) || options.wholeCell) {
      if (replaced(text) === text) return undefined;
      next = readChoices(choices, replaced(text));
    } else {
      // Each choice by itself, so the others keep their value whatever their label says.
      const entries = value.flatMap((entry: unknown) => {
        const label = readText(entry);
        return replaced(label) === label ? [entry] : readChoices(choices, replaced(label));
      });
      next = [...new Set(entries)];
    }
  } else {
    if (replaced(text) === text) return undefined;
    next =
      choiceKind(column) === "one"
        ? // What was replaced is a label, so the new text is one first.
          parseOption(normalizeOptions(column.options), replaced(text), true)
        : prepareCellValue(column, kindValue, replaced(text), "paste", row).value;
  }
  return equals(value, next) ? undefined : { value: next };
}

/** One label or value, else several with commas; text that is neither stays as it is. */
function readChoices(choices: readonly NormalizedOption[], text: string): unknown[] {
  if (text.trim() === "") return [];
  const isChoice = (value: unknown) => choices.some((choice) => choice.value === value);
  const whole = parseOption(choices, text, true);
  if (isChoice(whole)) return [whole];
  const parts = parseCsv(text)
    .flat()
    .filter((part) => part.trim() !== "")
    .map((part) => parseOption(choices, part.trim(), true));
  return parts.every(isChoice) ? parts : [text.trim()];
}
