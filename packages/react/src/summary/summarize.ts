import type { GridColumnMeta, GridSummaryKind } from "../components/types.js";
import { isEmptyCell } from "../filter/isEmptyCell.js";
import { decimalPlaces, roundTo } from "../fill/series.js";

/** An average gets this many digits more than the most precise value. */
const AVERAGE_DIGITS = 2;

/** Digits after the point from which a value is itself noise, such as 0.30000000000000004. */
const NOISE_PLACES = 12;

function tidy(total: number, places: number): number {
  return places > NOISE_PLACES ? Number(total.toPrecision(NOISE_PLACES)) : roundTo(total, places);
}

/**
 * One total over the values of a column. Anything that is not a finite number
 * is left out, such as an empty cell or text a form keeps as an error. `count`
 * counts the filled cells of any type. Null when there is nothing to show.
 */
export function summarize(kind: GridSummaryKind, values: Iterable<unknown>): number | null {
  let filled = 0;
  let count = 0;
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;
  let places = 0;
  for (const value of values) {
    if (!isEmptyCell(value)) filled += 1;
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    count += 1;
    sum += value;
    min = Math.min(min, value);
    max = Math.max(max, value);
    if (!Number.isInteger(value)) places = Math.max(places, decimalPlaces(value));
  }
  if (kind === "count") return filled;
  // Rounded to the precision of the values, so 0.1 + 0.2 is 0.3.
  if (kind === "sum") return tidy(sum, places);
  if (count === 0) return null;
  if (kind === "average") return tidy(sum / count, places + AVERAGE_DIGITS);
  return kind === "min" ? min : max;
}

/** The values of a column in these rows. */
export function* columnValues(
  column: GridColumnMeta,
  rows: readonly unknown[],
): Generator<unknown, void, undefined> {
  const field = column.accessorKey ?? column.id;
  for (const row of rows) yield (row as Record<string, unknown>)[field];
}
