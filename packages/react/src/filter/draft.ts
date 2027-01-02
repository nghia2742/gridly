import { readDuration, showDuration } from "../cellTypes/duration.js";
import { numberToEditText, parseFormattedNumber } from "../cellTypes/numberFormat.js";
import type { GridColumnMeta } from "../components/types.js";
import { isFilterCondition } from "./condition.js";
import type { GridFilterCondition, GridFilterKind, GridFilterOperator } from "./types.js";

/** Operators per kind, in the order of the list. The first one is what the menu starts with. */
export const FILTER_OPERATORS: Record<GridFilterKind, readonly GridFilterOperator[]> = {
  text: ["contains", "notContains", "equals", "startsWith", "empty", "notEmpty"],
  number: [
    "equals",
    "notEquals",
    "greaterThan",
    "greaterThanOrEqual",
    "lessThan",
    "lessThanOrEqual",
    "between",
    "empty",
    "notEmpty",
  ],
  date: ["equals", "before", "after", "between", "empty", "notEmpty"],
  choice: ["anyOf", "empty", "notEmpty"],
};

/** What the filter fields hold while the user types. `second` is the upper end of "between". */
export interface FilterDraft {
  operator: GridFilterOperator;
  first: string;
  second: string;
}

/** What the number filter needs to know to read and show a number as the column does. */
type NumberColumn = Partial<GridColumnMeta> | undefined;

/** The end of a condition as the user would type it; the editor of the column shows the same. */
function boundText(bound: string | number | null, column: NumberColumn): string {
  if (typeof bound === "number" && column?.editor === "duration") {
    return showDuration(bound, column as GridColumnMeta);
  }
  return typeof bound === "number" && column?.format !== undefined
    ? numberToEditText(bound, column.format, column.locale)
    : String(bound ?? "");
}

/** Fields for a filter value. Values made outside Gridly show as empty fields. */
export function draftOf(kind: GridFilterKind, value: unknown, column?: NumberColumn): FilterDraft {
  const operator = FILTER_OPERATORS[kind][0] ?? "contains";
  if (typeof value === "string" && value !== "" && kind !== "choice") {
    return { operator: "contains", first: value, second: "" };
  }
  if (!isFilterCondition(value)) return { operator, first: "", second: "" };
  if (value.operator === "between") {
    return {
      operator: "between",
      first: boundText(value.from, column),
      second: boundText(value.to, column),
    };
  }
  return {
    operator: value.operator,
    first: "value" in value ? boundText(value.value, column) : "",
    second: "",
  };
}

/** A typed value as the column compares it; undefined while it is not one. */
export function readBound(
  kind: GridFilterKind,
  text: string,
  column?: NumberColumn,
): string | number | undefined {
  if (kind !== "number") return text === "" ? undefined : text;
  if (text.trim() === "") return undefined;
  if (column?.editor === "duration") return readDuration(text, column as GridColumnMeta);
  if (column?.format !== undefined) {
    return parseFormattedNumber(text, column.format, column.locale, true);
  }
  const number = Number(text);
  return Number.isNaN(number) ? undefined : number;
}

/**
 * The filter value of the fields: a plain string for "contains", a condition for the rest, and
 * undefined while something is still missing.
 */
export function valueOf(kind: GridFilterKind, draft: FilterDraft, column?: NumberColumn): unknown {
  const { operator, first, second } = draft;
  if (operator === "empty" || operator === "notEmpty") return { operator };
  if (operator === "anyOf") return undefined;
  if (operator === "contains") return first === "" ? undefined : first;
  const from = readBound(kind, first, column);
  if (operator === "between") {
    const to = readBound(kind, second, column);
    if (from === undefined && to === undefined) return undefined;
    return { operator, from: from ?? null, to: to ?? null } satisfies GridFilterCondition;
  }
  return from === undefined ? undefined : { operator, value: from };
}
