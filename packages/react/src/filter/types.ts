/** What a column's filter offers: text search, number or date comparison, or a list of values. */
export type GridFilterKind = "text" | "number" | "date" | "choice";

/** One value of an `anyOf` filter. `null` stands for an empty cell. */
export type GridFilterChoiceValue = string | number | boolean | null;

/**
 * The filter value the column menu writes for everything but "contains", which stays a plain
 * string. It is plain JSON, so it can be stored or put in a URL.
 */
export type GridFilterCondition =
  | { operator: "contains" | "notContains" | "startsWith"; value: string }
  | { operator: "equals" | "notEquals"; value: string | number }
  | {
      operator: "greaterThan" | "greaterThanOrEqual" | "lessThan" | "lessThanOrEqual";
      value: number;
    }
  /** Dates are `YYYY-MM-DD` text. */
  | { operator: "before" | "after"; value: string }
  /** Includes both ends. `null` leaves an end open. Strings are dates, `YYYY-MM-DD`. */
  | { operator: "between"; from: number | string | null; to: number | string | null }
  /** Keeps cells that hold one of the values. An empty list keeps every row. */
  | { operator: "anyOf"; values: GridFilterChoiceValue[] }
  | { operator: "empty" | "notEmpty" };

export type GridFilterOperator = GridFilterCondition["operator"];
