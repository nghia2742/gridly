import { choiceKind } from "../cellTypes/choiceKind.js";
import type { GridColumnMeta } from "../components/types.js";
import { conditionTest, isFilterCondition } from "../filter/condition.js";

type Test = (cell: unknown) => boolean;

/**
 * How a filter value that is neither typed text nor a condition is read: by the first value the
 * column holds.
 */
export type ValueFilter = "text" | "numberRange" | "equals" | "includes" | "dateRange" | "weak";

export function valueFilterOf(sample: unknown): ValueFilter {
  if (typeof sample === "string") return "text";
  if (typeof sample === "number") return "numberRange";
  if (typeof sample === "boolean") return "equals";
  if (Array.isArray(sample)) return "includes";
  if (Object.prototype.toString.call(sample) === "[object Date]") return "dateRange";
  return sample !== null && typeof sample === "object" ? "equals" : "weak";
}

function textFilter(value: unknown): Test {
  const wanted = String(value).toLowerCase();
  return (cell) => cell != null && String(cell).toLowerCase().includes(wanted);
}

const ordered = (min: number, max: number): [number, number] =>
  min > max ? [max, min] : [min, max];

const timestamp = (value: unknown): number =>
  value instanceof Date
    ? value.getTime()
    : typeof value === "number"
      ? value
      : value == null || value === ""
        ? NaN
        : new Date(value as string).getTime();

/** An open end of a range is given as blank. */
function numberRange(value: unknown): Test {
  const [from, to] = value as unknown[];
  const read = (end: unknown) => (typeof end !== "number" ? parseFloat(end as string) : end);
  const low = read(from);
  const high = read(to);
  const [min, max] = ordered(
    from === null || Number.isNaN(low) ? -Infinity : low,
    to === null || Number.isNaN(high) ? Infinity : high,
  );
  return (cell) => typeof cell === "number" && cell >= min && cell <= max;
}

function dateRange(value: unknown): Test {
  const [from, to] = value as unknown[];
  const low = timestamp(from);
  const high = timestamp(to);
  const [min, max] = ordered(
    Number.isNaN(low) ? -Infinity : low,
    Number.isNaN(high) ? Infinity : high,
  );
  return (cell) => {
    const time = timestamp(cell);
    return time >= min && time <= max;
  };
}

function valueTest(kind: ValueFilter, value: unknown): Test {
  switch (kind) {
    case "text":
      return textFilter(value);
    case "numberRange":
      return numberRange(value);
    case "dateRange":
      return dateRange(value);
    case "equals":
      return (cell) => cell === value;
    case "weak":
      return (cell) => cell == value;
    case "includes": {
      const wanted = value as ArrayLike<never>;
      return (cell) => {
        if (typeof cell !== "string" && !Array.isArray(cell)) return false;
        for (let index = 0; index < wanted.length; index += 1) {
          if (cell.includes(wanted[index]!)) return true;
        }
        return false;
      };
    }
  }
}

/**
 * The test of one column's filter. `first` decides how it compares and `last` is what it looks
 * for: they differ only when a column is listed twice. `sample` is read for other values only.
 */
export function filterTest(
  column: GridColumnMeta,
  first: unknown,
  last: unknown,
  sample: () => ValueFilter,
): Test {
  // Columns that show another text than they hold.
  const labelled =
    choiceKind(column) !== undefined || ["file", "phone", "time"].includes(column.editor as string);
  const condition =
    typeof first === "string" && first !== "" && labelled
      ? { operator: "contains" as const, value: first }
      : first;
  if (typeof condition === "string") return textFilter(last);
  if (isFilterCondition(condition)) return conditionTest(condition, column);
  return valueTest(sample(), last);
}
