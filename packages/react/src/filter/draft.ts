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

/** Fields for a filter value. Values made outside Gridly show as empty fields. */
export function draftOf(kind: GridFilterKind, value: unknown): FilterDraft {
  const operator = FILTER_OPERATORS[kind][0] ?? "contains";
  if (typeof value === "string" && value !== "" && kind !== "choice") {
    return { operator: "contains", first: value, second: "" };
  }
  if (!isFilterCondition(value)) return { operator, first: "", second: "" };
  if (value.operator === "between") {
    return {
      operator: "between",
      first: String(value.from ?? ""),
      second: String(value.to ?? ""),
    };
  }
  return {
    operator: value.operator,
    first: "value" in value ? String(value.value) : "",
    second: "",
  };
}

/** A typed value as the column compares it; undefined while it is not one. */
export function readBound(kind: GridFilterKind, text: string): string | number | undefined {
  if (kind !== "number") return text === "" ? undefined : text;
  const number = Number(text);
  return text.trim() === "" || Number.isNaN(number) ? undefined : number;
}

/**
 * The filter value of the fields: a plain string for "contains", a condition for the rest, and
 * undefined while something is still missing.
 */
export function valueOf(kind: GridFilterKind, draft: FilterDraft): unknown {
  const { operator, first, second } = draft;
  if (operator === "empty" || operator === "notEmpty") return { operator };
  if (operator === "anyOf") return undefined;
  if (operator === "contains") return first === "" ? undefined : first;
  const from = readBound(kind, first);
  if (operator === "between") {
    const to = readBound(kind, second);
    if (from === undefined && to === undefined) return undefined;
    return { operator, from: from ?? null, to: to ?? null } satisfies GridFilterCondition;
  }
  return from === undefined ? undefined : { operator, value: from };
}
