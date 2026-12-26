import type { GridColumnFiltersState } from "../components/types.js";
import type { GridFilterChoiceValue, GridFilterCondition, GridFilterOperator } from "./types.js";

const OPERATORS: Record<GridFilterOperator, true> = {
  contains: true,
  notContains: true,
  startsWith: true,
  equals: true,
  notEquals: true,
  greaterThan: true,
  greaterThanOrEqual: true,
  lessThan: true,
  lessThanOrEqual: true,
  before: true,
  after: true,
  between: true,
  anyOf: true,
  empty: true,
  notEmpty: true,
};

/** Whether a filter value is one of Gridly's conditions; other values are left to TanStack. */
export function isFilterCondition(value: unknown): value is GridFilterCondition {
  if (typeof value !== "object" || value === null || !("operator" in value)) return false;
  return typeof value.operator === "string" && Object.hasOwn(OPERATORS, value.operator);
}

export function isEmptyCell(cell: unknown): boolean {
  return cell == null || cell === "" || (Array.isArray(cell) && cell.length === 0);
}

const toText = (cell: unknown): string => (cell == null ? "" : String(cell).toLowerCase());

/** A number, also one kept as text; undefined for anything that is not a number. */
function toNumber(cell: unknown): number | undefined {
  if (typeof cell === "string" && cell.trim() === "") return undefined;
  if (typeof cell !== "number" && typeof cell !== "string") return undefined;
  const number = Number(cell);
  return Number.isNaN(number) ? undefined : number;
}

/** The day of `YYYY-MM-DD` text, also with a time after it. Such text sorts like the dates. */
function toDay(cell: unknown): string | undefined {
  return typeof cell === "string" ? /^\d{4}-\d{2}-\d{2}(?!\d)/.exec(cell)?.[0] : undefined;
}

/** Cell and bound as the type of the bound; undefined when the cell has no such value. */
function compare(cell: unknown, bound: number | string): number | undefined {
  const value = typeof bound === "number" ? toNumber(cell) : toDay(cell);
  if (value === undefined) return undefined;
  return value < bound ? -1 : value > bound ? 1 : 0;
}

function holds(
  bound: number | string,
  test: (order: number) => boolean,
): (cell: unknown) => boolean {
  return (cell) => {
    const order = compare(cell, bound);
    return order !== undefined && test(order);
  };
}

function equalTo(value: string | number): (cell: unknown) => boolean {
  if (typeof value === "number") return (cell) => toNumber(cell) === value;
  const wanted = toText(value);
  return (cell) => toText(cell) === wanted;
}

/** Turns a condition into the test for one cell value. Text is compared without case. */
export function conditionTest(condition: GridFilterCondition): (cell: unknown) => boolean {
  switch (condition.operator) {
    case "contains":
    case "notContains": {
      const wanted = toText(condition.value);
      const keep = condition.operator === "contains";
      return (cell) => toText(cell).includes(wanted) === keep;
    }
    case "startsWith": {
      const wanted = toText(condition.value);
      return (cell) => toText(cell).startsWith(wanted);
    }
    case "equals":
      return equalTo(condition.value);
    case "notEquals": {
      const equal = equalTo(condition.value);
      return (cell) => !equal(cell);
    }
    case "greaterThan":
    case "after":
      return holds(condition.value, (order) => order > 0);
    case "greaterThanOrEqual":
      return holds(condition.value, (order) => order >= 0);
    case "lessThan":
    case "before":
      return holds(condition.value, (order) => order < 0);
    case "lessThanOrEqual":
      return holds(condition.value, (order) => order <= 0);
    case "between": {
      const { from, to } = condition;
      if (from === null && to === null) return () => true;
      const above = from === null ? () => true : holds(from, (order) => order >= 0);
      const below = to === null ? () => true : holds(to, (order) => order <= 0);
      return (cell) => above(cell) && below(cell);
    }
    case "anyOf": {
      if (condition.values.length === 0) return () => true;
      const wanted = new Set<unknown>(condition.values);
      return (cell) => {
        if (isEmptyCell(cell)) return wanted.has(null) || wanted.has("");
        return Array.isArray(cell) ? cell.some((item) => wanted.has(item)) : wanted.has(cell);
      };
    }
    case "empty":
      return isEmptyCell;
    case "notEmpty":
      return (cell) => !isEmptyCell(cell);
  }
}

/** The filters with this column's value set; `undefined` or an empty string takes it out. */
export function withFilter(
  filters: GridColumnFiltersState,
  id: string,
  value: unknown,
): GridColumnFiltersState {
  if (value === undefined || value === "") return filters.filter((entry) => entry.id !== id);
  return filters.some((entry) => entry.id === id)
    ? filters.map((entry) => (entry.id === id ? { id, value } : entry))
    : [...filters, { id, value }];
}

/** The filter value of a list of checked values; nothing checked means no filter. */
export function anyOf(values: GridFilterChoiceValue[]): GridFilterCondition | undefined {
  return values.length === 0 ? undefined : { operator: "anyOf", values };
}
