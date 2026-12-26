import type { GridColumnMeta } from "../components/types.js";
import { normalizeOptions } from "../editing/options.js";
import type { GridLabels } from "../labels.js";
import { isEmptyCell, isFilterCondition } from "./condition.js";
import type { GridFilterChoiceValue } from "./types.js";

export interface FilterChoice {
  value: GridFilterChoiceValue;
  label: string;
}

/**
 * The values a column's checklist offers: the options of a select in their order, both states
 * of a checkbox, and any other value found in the data, sorted. "Empty" comes last, when some
 * cell is empty.
 */
export function filterChoices(
  column: GridColumnMeta,
  rows: readonly unknown[],
  labels: GridLabels,
): FilterChoice[] {
  const field = column.accessorKey ?? column.id;
  const options =
    column.editor === "select" || column.editor === "multiselect"
      ? normalizeOptions(column.options)
      : [];
  const known: FilterChoice[] =
    column.editor === "checkbox"
      ? [
          { value: true, label: labels.grid.checked },
          { value: false, label: labels.grid.unchecked },
        ]
      : options.filter((option) => option.value !== "");
  const seen = new Set<unknown>(known.map((choice) => choice.value));
  const found: FilterChoice[] = [];
  let hasEmpty = false;
  const add = (value: unknown) => {
    if (seen.has(value)) return;
    seen.add(value);
    if (typeof value === "string" || typeof value === "number") {
      found.push({ value, label: String(value) });
    } else if (typeof value === "boolean") {
      found.push({ value, label: value ? labels.grid.checked : labels.grid.unchecked });
    }
  };
  for (const row of rows) {
    const cell = (row as Record<string, unknown> | null | undefined)?.[field];
    if (isEmptyCell(cell)) hasEmpty = true;
    else if (Array.isArray(cell)) cell.forEach(add);
    else add(cell);
  }
  const collator = new Intl.Collator(undefined, { numeric: true });
  found.sort((a, b) => collator.compare(a.label, b.label));
  const emptyLabel = options.find((option) => option.value === "")?.label;
  return [
    ...known,
    ...found,
    ...(hasEmpty ? [{ value: null, label: emptyLabel ?? labels.filter.emptyChoice }] : []),
  ];
}

/** The values checked for a filter value. A plain string checks every value that contains it. */
export function checkedChoices(
  filter: unknown,
  choices: readonly FilterChoice[],
): GridFilterChoiceValue[] {
  if (typeof filter === "string" && filter !== "") {
    const wanted = filter.toLowerCase();
    return choices
      .filter(({ value }) => value !== null && String(value).toLowerCase().includes(wanted))
      .map(({ value }) => value);
  }
  return isFilterCondition(filter) && filter.operator === "anyOf" ? filter.values : [];
}
