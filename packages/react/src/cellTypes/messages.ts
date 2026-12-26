/**
 * Texts of the built-in cell types: validation messages and the few words their
 * cells and editors show. `labels.ts` offers them as the `cells` group. They are
 * apart from it because the CSV helpers need them without React.
 */
export const defaultCellLabels = {
  invalidValue: "Invalid value",
  invalidNumber: "Invalid number",
  invalidBoolean: "Invalid boolean",
  /** A value of the wrong JavaScript type, such as text in a number cell. */
  invalidType: (expected: string, received: string) =>
    `Invalid input: expected ${expected}, received ${received}`,
  invalidOption: (values: readonly string[]) =>
    `Invalid option: expected one of ${values.join("|")}`,
};

export type CellLabels = typeof defaultCellLabels;

/** What a value is, as validation messages name it. */
export function describeValue(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "number") return Number.isFinite(value) ? "number" : String(value);
  return typeof value === "object" ? (Array.isArray(value) ? "array" : "object") : typeof value;
}
