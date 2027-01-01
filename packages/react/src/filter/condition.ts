import { fileNames } from "../cellTypes/files.js";
import { cellTypeOf } from "../cellTypes/index.js";
import { defaultLabels } from "../labels.js";
import { choiceKind } from "../cellTypes/choiceKind.js";
import type { GridColumnFiltersState, GridColumnMeta } from "../components/types.js";
import { normalizeOptions, optionLabel } from "../editing/options.js";
import { filterKind } from "./filterKind.js";
import { isEmptyCell } from "./isEmptyCell.js";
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

/** Whether a filter value is one of Gridly's conditions; other values are read by rowModel/filter.ts. */
export function isFilterCondition(value: unknown): value is GridFilterCondition {
  if (typeof value !== "object" || value === null || !("operator" in value)) return false;
  return typeof value.operator === "string" && Object.hasOwn(OPERATORS, value.operator);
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

/**
 * The texts a cell is searched by, in lower case: its value and, for a column with options, the
 * label it shows, for an array also the label of each entry.
 */
function textReader(column: GridColumnMeta | undefined): (cell: unknown) => string[] {
  if (column?.editor === "file") return (cell) => [toText(fileNames(cell))];
  // Also as shown and copied: "0901 234 567", "9:00 AM".
  if (column?.editor === "phone" || column?.editor === "time") {
    const type = cellTypeOf(column);
    return (cell) => [
      toText(cell),
      toText(type.toText(cell, column)),
      ...(column.editor === "time" ? [toText(type.format(cell, column, defaultLabels))] : []),
    ];
  }
  if (choiceKind(column) === undefined) {
    return (cell) => [toText(cell)];
  }
  const options = normalizeOptions(column!.options);
  const labels = new Map(options.map(({ value }) => [value, toText(optionLabel(options, value))]));
  const labelOf = (value: unknown) => labels.get(value as string) ?? toText(value);
  return (cell) => {
    if (!Array.isArray(cell)) return [toText(cell), labelOf(cell)];
    const shown = cell.map(labelOf);
    return [toText(cell), ...shown, shown.join(", ")];
  };
}

function equalTo(value: string | number, column: GridColumnMeta | undefined) {
  if (typeof value === "number") return (cell: unknown) => toNumber(cell) === value;
  // A day matches every time on it, in a column of dates. Elsewhere it is text like any other.
  if (toDay(value) === value && column !== undefined && filterKind(column, undefined) === "date") {
    return (cell: unknown) => toDay(cell) === value;
  }
  const wanted = toText(value);
  const texts = textReader(column);
  return (cell: unknown) => texts(cell).includes(wanted);
}

/**
 * Turns a condition into the test for one cell value. Text is compared without case. The column
 * says whether text is a date, and which labels its values are shown with.
 */
export function conditionTest(
  condition: GridFilterCondition,
  column?: GridColumnMeta,
): (cell: unknown) => boolean {
  switch (condition.operator) {
    case "contains":
    case "notContains": {
      const wanted = toText(condition.value);
      const keep = condition.operator === "contains";
      const texts = textReader(column);
      return (cell) => texts(cell).some((text) => text.includes(wanted)) === keep;
    }
    case "startsWith": {
      const wanted = toText(condition.value);
      const texts = textReader(column);
      return (cell) => texts(cell).some((text) => text.startsWith(wanted));
    }
    case "equals":
      return equalTo(condition.value, column);
    case "notEquals": {
      const equal = equalTo(condition.value, column);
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
