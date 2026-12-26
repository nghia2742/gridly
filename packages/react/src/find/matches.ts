export interface FindOptions {
  matchCase: boolean;
  /** The whole text of a cell has to match, not a part of it. */
  wholeCell: boolean;
}

/** The pattern for a typed text, which has no special characters. */
export function findPattern(query: string, { matchCase, wholeCell }: FindOptions): RegExp {
  const text = query.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  return new RegExp(wholeCell ? `^(?:${text})$` : text, matchCase ? "u" : "iu");
}

/** A column to search: the field of a row it shows, and how its cells read as text. */
export interface FindColumn {
  field: string;
  toText: (value: unknown) => string;
}

/**
 * Every matching cell, row by row, as `rowIndex * columns.length + columnIndex`. Plain numbers
 * keep a search with 200,000 matches cheap, and sorted for `matchAfter` and `matchIndex`.
 */
export function findMatches(
  rows: readonly { original: unknown }[],
  columns: readonly FindColumn[],
  query: string,
  options: FindOptions,
): number[] {
  const matches: number[] = [];
  if (query === "") return matches;
  const pattern = findPattern(query, options);
  let key = 0;
  for (const row of rows) {
    const record = row.original as Record<string, unknown>;
    for (const column of columns) {
      const text = column.toText(record[column.field]);
      if (text !== "" && pattern.test(text)) matches.push(key);
      key += 1;
    }
  }
  return matches;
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
