import type { ShownText } from "./cellText.js";

export interface FindOptions {
  matchCase: boolean;
  /** The whole text of a cell has to match, not a part of it. */
  wholeCell: boolean;
}

/** The pattern for a typed text, which has no special characters. */
export function findPattern(query: string, { matchCase, wholeCell }: FindOptions): RegExp {
  const text = query
    .replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")
    // A formatted number holds spaces that do not break, which nobody types.
    .replace(/[ \u00a0\u202f]/g, "[ \\u00a0\\u202f]");
  return new RegExp(wholeCell ? `^(?:${text})$` : text, matchCase ? "u" : "iu");
}

/** A column to search: the field of a row it shows, and how its cells read as text. */
export interface FindColumn {
  field: string;
  toText: (value: unknown) => string;
  /** What the cells show, where that differs from `toText`: "45%" for 0.45. */
  shown?: ShownText | undefined;
}

/**
 * Every matching cell, row by row, as `rowIndex * columns.length + columnIndex`. Plain numbers
 * keep a search with 200,000 matches cheap, and sorted for `matchAfter` and `matchIndex`.
 * `within` are the only cells to look at, when the others are known not to match.
 */
export function findMatches(
  rows: readonly { original: unknown }[],
  columns: readonly FindColumn[],
  query: string,
  options: FindOptions,
  within?: readonly number[],
): number[] {
  if (query === "") return [];
  const pattern = findPattern(query, options);
  const tests = columns.map(({ field, toText, shown }) => {
    const read = shown?.canHold?.(query) === false ? undefined : shown?.read;
    return (row: { original: unknown }) => {
      const value = (row.original as Record<string, unknown>)[field];
      const text = toText(value);
      if (text === "") return false;
      return pattern.test(text) || (read !== undefined && pattern.test(read(value)));
    };
  });
  if (within !== undefined) {
    return within.filter((key) => {
      const row = rows[Math.floor(key / columns.length)];
      return row !== undefined && tests[key % columns.length]?.(row) === true;
    });
  }
  const matches: number[] = [];
  let key = 0;
  for (const row of rows) {
    for (const test of tests) {
      if (test(row)) matches.push(key);
      key += 1;
    }
  }
  return matches;
}

/** Whether a cell can only match `next` when it matched `previous`: one letter more was typed. */
export function isNarrower(previous: string, next: string, { wholeCell }: FindOptions): boolean {
  return !wholeCell && previous !== "" && next.includes(previous);
}

/** Index of the first match at or after a cell; the number of matches when there is none. */
function firstFrom(matches: readonly number[], key: number): number {
  let low = 0;
  let high = matches.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((matches[middle] ?? 0) < key) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** Place of a cell among the matches, counting from 0; -1 when it is not one. */
export function matchIndex(matches: readonly number[], key: number): number {
  const index = firstFrom(matches, key);
  return matches[index] === key ? index : -1;
}

/** The closest match from a cell on, going round at the end. `from` is -1 without a cell. */
export function matchAfter(
  matches: readonly number[],
  from: number,
  move: "here" | "next" | "previous",
): number | undefined {
  if (move === "previous") return matches[firstFrom(matches, from) - 1] ?? matches.at(-1);
  return matches[firstFrom(matches, move === "next" ? from + 1 : from)] ?? matches[0];
}

/** The text with every match replaced. The replacement is taken literally. */
export function replaceMatches(
  text: string,
  query: string,
  replacement: string,
  options: FindOptions,
): string {
  const { flags, source } = findPattern(query, options);
  return text.replace(new RegExp(source, `${flags}g`), () => replacement);
}
