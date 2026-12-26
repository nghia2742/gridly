import type { GridColumnMeta } from "../components/types.js";
import { conditionTest, isFilterCondition } from "./condition.js";

/** How a column's filter value is applied; other values keep TanStack's own choice. */
export function columnFilterFn(value: unknown, column: GridColumnMeta) {
  const hasLabels = column.editor === "select" || column.editor === "multiselect";
  const condition =
    typeof value === "string" && value !== "" && hasLabels
      ? ({ operator: "contains", value } as const)
      : value;
  // Typed text has to match numbers too, not only strings.
  if (typeof condition === "string") return { filterFn: "includesString" };
  if (!isFilterCondition(condition)) return {};
  const test = conditionTest(condition, column);
  const filterFn = (row: { getValue: (id: string) => unknown }, id: string) =>
    test(row.getValue(id));
  // TanStack would drop the filter as empty by the rules of the function it replaces.
  return { filterFn: Object.assign(filterFn, { autoRemove: () => false }) };
}
