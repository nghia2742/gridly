import { cellTypeOf } from "../cellTypes/index.js";
import type { GridColumnMeta, GridSortingState } from "../components/types.js";
import { valueReader } from "./values.js";

/**
 * Sorting of row indexes. Each sorted column is read once into one rank per row, and the rows
 * are placed by rank. Values that do not compare consistently, such as `0` next to `null`, have
 * no ranks; then the rows are sorted by comparing them in pairs.
 */

/** How the values of a column compare; `type`: by the text its cell type gives. */
export type SortKind = "type" | "alphanumeric" | "text" | "datetime" | "basic";

/** Rows the kind of a column, and the first direction of its header, are read from. */
const SAMPLE = 10;

export interface SortColumn {
  id: string;
  desc: boolean;
  read: (row: unknown) => unknown;
  kind: SortKind;
  column: GridColumnMeta;
  words: Words;
}

function autoKind(read: SortColumn["read"], sample: readonly unknown[]): SortKind {
  let isString = false;
  for (const row of sample) {
    const value = read(row);
    if (Object.prototype.toString.call(value) === "[object Date]") return "datetime";
    if (typeof value === "string") {
      isString = true;
      if (/[0-9]/.test(value)) return "alphanumeric";
    }
  }
  return isString ? "text" : "basic";
}

/** How the text of a locale sorts: accented letters beside the plain ones. */
export interface Words {
  compare: (a: string, b: string) => number;
  /** Whether `a` to `z` and spaces sort as their code units do, which is much faster. */
  plain: boolean;
}

const collators = new Map<string, Words>();

export function wordsOf(locale = "en-US"): Words {
  let words = collators.get(locale);
  if (words === undefined) {
    const collator = new Intl.Collator(locale);
    // Others move letters, or pairs of letters, as Estonian does with "z" and Danish with "aa".
    const plain = /^(de|en|es|fr|id|it|nl|pt|vi)\b/i.test(locale);
    collators.set(locale, (words = { compare: collator.compare, plain }));
  }
  return words;
}

/** The sorted columns the grid can sort by, in order. `sample` are the first rows to sort. */
export function sortColumns(
  sorting: GridSortingState,
  columns: readonly GridColumnMeta[],
  sample: readonly unknown[],
): SortColumn[] {
  return sorting.flatMap(({ id, desc }) => {
    const column = columns.find((entry) => entry.id === id);
    if (column === undefined || (column as { sortable?: boolean }).sortable === false) return [];
    const read = valueReader(column);
    const kind =
      cellTypeOf(column).sortText !== undefined ? "type" : autoKind(read, sample.slice(0, SAMPLE));
    return [{ id, desc, read, kind, column, words: wordsOf(column.locale) }];
  });
}

/** Whether a header first sorts from the largest value down. */
export function sortsDescendingFirst(column: GridColumnMeta, sample: readonly unknown[]): boolean {
  if (cellTypeOf(column).sortText !== undefined) return false;
  const read = valueReader(column);
  for (const row of sample.slice(0, SAMPLE)) {
    const value = read(row);
    if (value != null) return typeof value !== "string";
  }
  return true;
}

/** The sorting after a click on the header of a column; `multi` with Shift. */
export function toggleSorting(
  sorting: GridSortingState,
  id: string,
  descendingFirst: boolean,
  multi: boolean,
): GridSortingState {
  const current = sorting.find((sort) => sort.id === id);
  // First one direction, then the other, then no sort.
  const desc = current === undefined ? descendingFirst : !current.desc;
  const remove = current !== undefined && current.desc !== descendingFirst;
  if (multi && sorting.length > 0) {
    if (current === undefined) return [...sorting, { id, desc }];
    if (remove) return sorting.filter((sort) => sort.id !== id);
    return sorting.map((sort) => (sort.id === id ? { ...sort, desc } : sort));
  }
  return remove ? [] : [{ id, desc }];
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  return typeof value === "number" && Number.isFinite(value) ? String(value) : "";
}

const isDigit = (code: number) => code >= 48 && code <= 57;

/**
 * Where a stretch ends: one space, or a run of other text, so words compare one by one, as they
 * do in a Vietnamese list of names. With `numbers`, a run of digits is a stretch of its own.
 */
function chunkEnd(text: string, start: number, numbers: boolean): number {
  const code = text.charCodeAt(start);
  if (code === 32) return start + 1;
  const numeric = numbers && isDigit(code);
  let end = start + 1;
  for (; end < text.length; end += 1) {
    const next = text.charCodeAt(end);
    if (next === 32 || (numbers && isDigit(next) !== numeric)) break;
  }
  return end;
}

function chunksFrom(text: string, start: number, numbers: boolean): number {
  let count = 0;
  for (let index = start; index < text.length; index = chunkEnd(text, index, numbers)) count += 1;
  return count;
}

/** The number the digits from `start` to `end` spell, without cutting them out. */
function numberIn(text: string, start: number, end: number): number {
  // Longer runs round, as `parseInt` does.
  if (end - start > 15) return parseInt(text.slice(start, end), 10);
  let number = 0;
  for (let index = start; index < end; index += 1)
    number = number * 10 + text.charCodeAt(index) - 48;
  return number;
}

/** Two stretches of text compared as `<` compares strings, without cutting them out. */
function compareParts(
  a: string,
  aStart: number,
  aEnd: number,
  b: string,
  bStart: number,
  bEnd: number,
): number {
  const shared = Math.min(aEnd - aStart, bEnd - bStart);
  for (let index = 0; index < shared; index += 1) {
    const difference = a.charCodeAt(aStart + index) - b.charCodeAt(bStart + index);
    if (difference !== 0) return difference > 0 ? 1 : -1;
  }
  return order(aEnd - aStart, bEnd - bStart);
}

const order = <T>(a: T, b: T): number => (a === b ? 0 : a > b ? 1 : -1);

/**
 * Text with numbers in it: "item 2" before "item 10". The text between the numbers compares
 * by `words`, or by code units without one. Without `numbers`, digits compare as letters do.
 */
export function compareAlphanumeric(
  a: string,
  b: string,
  words?: Words["compare"],
  numbers = true,
): number {
  let ai = 0;
  let bi = 0;
  while (ai < a.length && bi < b.length) {
    const numeric = numbers && isDigit(a.charCodeAt(ai));
    if (numeric !== (numbers && isDigit(b.charCodeAt(bi)))) return numeric ? 1 : -1;
    const aEnd = chunkEnd(a, ai, numbers);
    const bEnd = chunkEnd(b, bi, numbers);
    const result = numeric
      ? order(numberIn(a, ai, aEnd), numberIn(b, bi, bEnd))
      : words === undefined
        ? compareParts(a, ai, aEnd, b, bi, bEnd)
        : words(a.slice(ai, aEnd), b.slice(bi, bEnd));
    if (result !== 0) return result;
    ai = aEnd;
    bi = bEnd;
  }
  return chunksFrom(a, ai, numbers) - chunksFrom(b, bi, numbers);
}

/** What two values of a column are compared as. */
function resolved({ kind, column }: SortColumn): (value: unknown) => unknown {
  if (kind === "alphanumeric" || kind === "text") return (value) => textOf(value).toLowerCase();
  if (kind === "datetime") return (value) => (value instanceof Date ? value.getTime() : value);
  if (kind === "basic") return (value) => value;
  const sortText = cellTypeOf(column).sortText!;
  return (value) => sortText(value, column);
}

/** How two resolved values of a column compare. */
function comparing({ kind, words }: SortColumn): (a: unknown, b: unknown) => number {
  if (kind === "alphanumeric" || kind === "text") {
    const numbers = kind === "alphanumeric";
    return (a, b) => compareAlphanumeric(a as string, b as string, words.compare, numbers);
  }
  return (a, b) =>
    typeof a === "string" && typeof b === "string" ? words.compare(a, b) : order(a, b);
}

/** Order of two rows by their places in `data`; equal rows keep the order of the data. */
export function rowComparator(
  data: readonly unknown[],
  columns: readonly SortColumn[],
): (a: number, b: number) => number {
  const parts = columns.map((column) => {
    const resolve = resolved(column);
    const compare = comparing(column);
    const { read, desc } = column;
    return (a: unknown, b: unknown) => {
      const left = read(a);
      const right = read(b);
      let result: number;
      // Cells without a value come last, and first in a descending sort.
      if (left === undefined || right === undefined) {
        result = left === right ? 0 : left === undefined ? 1 : -1;
      } else result = compare(resolve(left), resolve(right));
      return desc ? -result : result;
    };
  });
  return (a, b) => {
    const left = data[a];
    const right = data[b];
    for (const part of parts) {
      const result = part(left, right);
      if (result !== 0) return result;
    }
    return a - b;
  };
}

/** What a column that compares plain values holds, which says whether they have ranks. */
export interface Held {
  number: boolean;
  zero: boolean;
  boolean: boolean;
  text: boolean;
  blank: boolean;
  nothing: boolean;
  other: boolean;
}

const nothingHeld = (): Held => ({
  number: false,
  zero: false,
  boolean: false,
  text: false,
  blank: false,
  nothing: false,
  other: false,
});

/** Notes one value of a `basic` or `datetime` column. */
export function hold(held: Held, column: SortColumn, value: unknown): void {
  if (value === undefined) return;
  if (column.kind === "datetime" && value instanceof Date) value = value.getTime();
  if (typeof value === "number" && !Number.isNaN(value)) {
    held.number = true;
    if (value === 0) held.zero = true;
  } else if (value === null) held.nothing = true;
  else if (value === "") held.blank = true;
  else if (typeof value === "boolean") held.boolean = true;
  else if (typeof value === "string") held.text = true;
  else held.other = true;
}

/** Whether the values noted compare as one order, however they are paired. */
export function hasRanks(column: SortColumn, held: Held): boolean {
  if (column.kind !== "basic" && column.kind !== "datetime") return true;
  const { number, zero, boolean, text, blank, nothing, other } = held;
  if (other) return false;
  // Dates and numbers: an empty cell counts as 0.
  if (column.kind === "datetime") return !boolean && !text;
  if (boolean) return !(number || text || blank || nothing);
  if (text) return !(number || nothing);
  if (number) return !(blank && nothing) && !(zero && (blank || nothing));
  return !(blank && nothing);
}

/**
 * Sorting is written as generators that pause often, so that a large table can be sorted in
 * slices between which the page stays usable. `finish` runs one to its end at once.
 */
export type Sliced<T> = Generator<undefined, T, undefined>;

export function finish<T>(work: Generator<unknown, T, undefined>): T {
  for (;;) {
    const step = work.next();
    if (step.done === true) return step.value;
  }
}

/** A loop over rows pauses once in so many rounds. */
const PAUSE = 4095;
/** Longer lists are sorted in runs of this length, then merged. */
const RUN = 4096;

/** The sorted runs of `width` in `from` merged into one, using `to` as the other half. */
function* mergeRuns<T, L extends { readonly length: number; [index: number]: T }>(
  from: L,
  to: L,
  width: number,
  compare: (a: T, b: T) => number,
): Sliced<L> {
  const n = from.length;
  let written = 0;
  for (; width < n; width *= 2) {
    for (let start = 0; start < n; start += width * 2) {
      const middle = Math.min(start + width, n);
      const end = Math.min(start + width * 2, n);
      let left = start;
      let right = middle;
      for (let at = start; at < end; at += 1) {
        // Equal items keep their order: the left one goes first.
        to[at] =
          right >= end || (left < middle && compare(from[left]!, from[right]!) <= 0)
            ? from[left++]!
            : from[right++]!;
        if ((++written & PAUSE) === 0) yield;
      }
    }
    [from, to] = [to, from];
  }
  return from;
}

/** `items` sorted, by code units without a comparator. */
function* sortList<T>(
  items: T[],
  compare: ((a: T, b: T) => number) | undefined,
  sliced: boolean,
): Sliced<T[]> {
  if (!sliced || items.length <= RUN) return items.slice().sort(compare);
  const runs = new Array<T>(items.length);
  for (let start = 0; start < items.length; start += RUN) {
    const run = items.slice(start, start + RUN).sort(compare);
    for (let at = 0; at < run.length; at += 1) runs[start + at] = run[at]!;
    yield;
  }
  const by = compare ?? (order as (a: T, b: T) => number);
  return yield* mergeRuns<T, T[]>(runs, new Array<T>(items.length), RUN, by);
}

function* sortNumbers(keys: Float64Array, sliced: boolean): Sliced<Float64Array> {
  const runs = keys.slice();
  // The built-in sort of numbers is much faster than that of text, so its runs are longer.
  const width = sliced ? RUN * 16 : runs.length;
  for (let start = 0; start < runs.length; start += width) {
    runs.subarray(start, start + width).sort();
    yield;
  }
  const other = new Float64Array(runs.length);
  return yield* mergeRuns<number, Float64Array>(runs, other, width, order);
}

interface Ranks {
  /** One per row to sort; equal values share it. */
  of: Uint32Array;
  count: number;
}

function* numberRanks(keys: Float64Array, missing: Uint8Array, sliced: boolean): Sliced<Ranks> {
  const sorted = yield* sortNumbers(keys, sliced);
  let count = 0;
  for (let index = 0; index < sorted.length; index += 1) {
    if (index === 0 || sorted[index] !== sorted[count - 1]) sorted[count++] = sorted[index]!;
  }
  const of = new Uint32Array(keys.length);
  for (let index = 0; index < keys.length; index += 1) {
    if ((index & PAUSE) === PAUSE) yield;
    if (missing[index] === 1) {
      of[index] = count;
      continue;
    }
    const key = keys[index]!;
    let low = 0;
    let high = count - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sorted[middle]! < key) low = middle + 1;
      else high = middle;
    }
    of[index] = low;
  }
  return { of, count: count + 1 };
}

/** Lower-case letters and spaces, or an ISO date: sorted the same by code units and by locale. */
const isPlain = (text: string) => /^(?:[a-z ]*|\d{4}-[\dT:-]*)$/.test(text);

/** The rank of each of some different texts, by its place among them. Equal ones share one. */
function* rankDistinct(
  { distinct, ids }: Numbering,
  compare: ((a: string, b: string) => number) | undefined,
  sliced: boolean,
): Sliced<Ranks> {
  // Without a comparator the built-in sort compares code units, much faster.
  const sorted = yield* sortList(distinct, compare, sliced);
  const of = new Uint32Array(distinct.length);
  let rank = 0;
  for (let index = 0; index < sorted.length; index += 1) {
    if ((index & PAUSE) === PAUSE) yield;
    if (index > 0 && (compare === undefined || compare(sorted[index - 1]!, sorted[index]!) !== 0))
      rank += 1;
    of[ids.get(sorted[index]!)!] = rank;
  }
  return { of, count: sorted.length === 0 ? 0 : rank + 1 };
}

/** Texts numbered in the order they first appear. */
function numbering() {
  const ids = new Map<string, number>();
  const distinct: string[] = [];
  const idOf = (text: string) => {
    let id = ids.get(text);
    if (id === undefined) {
      id = distinct.push(text) - 1;
      ids.set(text, id);
    }
    return id;
  };
  return { distinct, ids, idOf };
}

type Numbering = Pick<ReturnType<typeof numbering>, "distinct" | "ids">;

/** Stretches that are ranked one by one, at most: six words with the spaces between them. */
const PARTS = 11;

/**
 * Ranks of text as `compareAlphanumeric` orders it: every value is cut once, each stretch is
 * ranked on its own, and the stretches are combined by placing. Values such as emails and names
 * share most of their stretches, so this compares far less than sorting them whole. Null when a
 * value has too many stretches.
 */
function* partRanks(
  keys: (string | undefined)[],
  words: Words,
  withNumbers: boolean,
  sliced: boolean,
): Sliced<Ranks | null> {
  const n = keys.length;
  const from = new Uint32Array(n);
  const levels: Ranks[] = [];
  for (;;) {
    const texts = numbering();
    // 0: the value has ended, 1: text, 2: digits.
    const type = new Uint8Array(n);
    const of = new Uint32Array(n);
    const numbers = new Float64Array(n);
    let numberCount = 0;
    let open = false;
    for (let index = 0; index < n; index += 1) {
      if ((index & PAUSE) === PAUSE) yield;
      const key = keys[index];
      const start = from[index]!;
      if (key === undefined || start >= key.length) continue;
      open = true;
      const end = chunkEnd(key, start, withNumbers);
      from[index] = end;
      if (withNumbers && isDigit(key.charCodeAt(start))) {
        type[index] = 2;
        numbers[numberCount++] = numberIn(key, start, end);
      } else {
        type[index] = 1;
        of[index] = texts.idOf(key.slice(start, end));
      }
    }
    if (!open) break;
    if (levels.length === PARTS) return null;
    const plain = words.plain && texts.distinct.every(isPlain);
    const text = yield* rankDistinct(texts, plain ? undefined : words.compare, sliced);
    const missing = new Uint8Array(numberCount);
    const digits = yield* numberRanks(numbers.subarray(0, numberCount), missing, sliced);
    // Rank 0 is an ended value, then text, then numbers.
    const base = text.count + 1;
    for (let index = 0, seen = 0; index < n; index += 1) {
      if ((index & PAUSE) === PAUSE) yield;
      if (type[index] === 1) of[index] = text.of[of[index]!]! + 1;
      else if (type[index] === 2) of[index] = base + digits.of[seen++]!;
    }
    levels.push({ of, count: base + digits.count });
  }
  let places = range(n);
  for (let level = levels.length - 1; level >= 0; level -= 1) {
    places = place(places, levels[level]!, false);
    yield;
  }
  const of = new Uint32Array(n);
  let rank = 0;
  let before = -1;
  for (let at = 0; at < n; at += 1) {
    if ((at & PAUSE) === PAUSE) yield;
    const index = places[at]!;
    if (keys[index] === undefined) continue;
    if (before !== -1 && levels.some((level) => level.of[index] !== level.of[before])) rank += 1;
    of[index] = rank;
    before = index;
  }
  const count = before === -1 ? 0 : rank + 1;
  for (let index = 0; index < n; index += 1) if (keys[index] === undefined) of[index] = count;
  return { of, count: count + 1 };
}

function* textRanks(
  keys: (string | undefined)[],
  { kind, words }: SortColumn,
  sliced: boolean,
): Sliced<Ranks> {
  const numbers = kind === "alphanumeric";
  let plain = words.plain && !numbers;
  for (let index = 0; plain && index < keys.length; index += 1) {
    if ((index & PAUSE) === PAUSE) yield;
    const key = keys[index];
    plain = key === undefined || isPlain(key);
  }
  if (!plain && (numbers || kind === "text")) {
    const ranks = yield* partRanks(keys, words, numbers, sliced);
    if (ranks !== null) return ranks;
  }
  const compare = plain
    ? undefined
    : numbers || kind === "text"
      ? (a: string, b: string) => compareAlphanumeric(a, b, words.compare, numbers)
      : words.compare;
  const whole = numbering();
  const of = new Uint32Array(keys.length);
  for (let index = 0; index < keys.length; index += 1) {
    if ((index & PAUSE) === PAUSE) yield;
    const key = keys[index];
    if (key !== undefined) of[index] = whole.idOf(key);
  }
  const ranks = yield* rankDistinct(whole, compare, sliced);
  for (let index = 0; index < keys.length; index += 1) {
    if ((index & PAUSE) === PAUSE) yield;
    of[index] = keys[index] === undefined ? ranks.count : ranks.of[of[index]!]!;
  }
  return { of, count: ranks.count + 1 };
}

/** Ranks of one column over `rows`, or null when its values have none. */
function* columnRanks(
  data: readonly unknown[],
  rows: Uint32Array,
  column: SortColumn,
  held: Held,
  sliced: boolean,
): Sliced<Ranks | null> {
  const { read, kind } = column;
  const values = new Array<unknown>(rows.length);
  const numeric = kind === "basic" || kind === "datetime";
  for (let index = 0; index < rows.length; index += 1) {
    if ((index & PAUSE) === PAUSE) yield;
    const value = read(data[rows[index]!]);
    values[index] = value;
    if (numeric) hold(held, column, value);
  }
  if (!hasRanks(column, held)) return null;
  if (numeric && !held.text) {
    const keys = new Float64Array(rows.length);
    const missing = new Uint8Array(rows.length);
    for (let index = 0; index < values.length; index += 1) {
      if ((index & PAUSE) === PAUSE) yield;
      const value = values[index];
      if (value === undefined) missing[index] = 1;
      // Adding 0 turns -0 into 0, which it equals.
      else keys[index] = Number(value) + 0;
    }
    return yield* numberRanks(keys, missing, sliced);
  }
  const resolve = resolved(column);
  for (let index = 0; index < values.length; index += 1) {
    if ((index & PAUSE) === PAUSE) yield;
    if (values[index] !== undefined) values[index] = resolve(values[index]);
  }
  return yield* textRanks(values as (string | undefined)[], column, sliced);
}

function range(length: number): Uint32Array<ArrayBuffer> {
  const places = new Uint32Array(length);
  for (let index = 0; index < length; index += 1) places[index] = index;
  return places;
}

/** Stable: rows of equal rank keep the order they have. */
function place(
  from: Uint32Array<ArrayBuffer>,
  ranks: Ranks,
  desc: boolean,
): Uint32Array<ArrayBuffer> {
  const { of, count } = ranks;
  const starts = new Uint32Array(count);
  for (let index = 0; index < of.length; index += 1) starts[of[index]!]! += 1;
  let at = 0;
  for (let step = 0; step < count; step += 1) {
    const rank = desc ? count - 1 - step : step;
    const size = starts[rank]!;
    starts[rank] = at;
    at += size;
  }
  const to = new Uint32Array(from.length);
  for (let index = 0; index < from.length; index += 1) {
    const row = from[index]!;
    to[starts[of[row]!]!++] = row;
  }
  return to;
}

export interface Sorted {
  /** Places in `data`, in the order shown. */
  order: Uint32Array;
  /** What each column holds; null when the rows were compared in pairs. */
  held: Held[] | null;
}

/** Sorts `rows`, which are places in `data` in ascending order. */
export function* sortRows(
  data: readonly unknown[],
  rows: Uint32Array,
  columns: readonly SortColumn[],
  sliced = false,
): Sliced<Sorted> {
  const held = columns.map(nothingHeld);
  const ranks: Ranks[] = [];
  for (let index = 0; index < columns.length; index += 1) {
    const found = yield* columnRanks(data, rows, columns[index]!, held[index]!, sliced);
    if (found === null) {
      const compare = rowComparator(data, columns);
      const sorted = yield* sortList(Array.from(rows), compare, sliced);
      return { order: Uint32Array.from(sorted), held: null };
    }
    ranks.push(found);
  }
  // Places within `rows`, from the last column to the first, so that the first one leads.
  let places = range(rows.length);
  for (let index = columns.length - 1; index >= 0; index -= 1) {
    places = place(places, ranks[index]!, columns[index]!.desc);
    yield;
  }
  for (let index = 0; index < places.length; index += 1) places[index] = rows[places[index]!]!;
  return { order: places, held };
}
