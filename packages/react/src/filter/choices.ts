import { settingsOf } from "../cellTypes/settings.js";
import type { GridCheckboxSettings } from "../components/types.js";
import { choiceKind } from "../cellTypes/choiceKind.js";
import type { GridColumnMeta } from "../components/types.js";
import { normalizeOptions } from "../editing/options.js";
import type { GridLabels } from "../labels.js";
import { isFilterCondition } from "./condition.js";
import { isEmptyCell } from "./isEmptyCell.js";
import type { GridFilterChoiceValue } from "./types.js";

export interface FilterChoice {
  value: GridFilterChoiceValue;
  label: string;
}

/**
 * The values a column's checklist offers: the options of a select in their order, both states
 * of a checkbox, and any other value found in the data, sorted. "Empty" comes last, when some
 * cell is empty.
 *
 * With `partial` rows are not all there is, as when a server filters them. Then only values the
 * column itself names are offered, and "Empty" always.
 */
export function filterChoices(
  column: GridColumnMeta,
  rows: readonly unknown[],
  labels: GridLabels,
  partial = false,
): FilterChoice[] {
  const field = column.accessorKey ?? column.id;
  const listed = column.filterChoices !== undefined;
  const cellOf = (row: unknown) => (row as Record<string, unknown> | null | undefined)?.[field];
  const isBoolean =
    column.editor === "checkbox" ||
    (partial && rows.some((row) => typeof cellOf(row) === "boolean"));
  const options = listed
    ? normalizeOptions(column.filterChoices)
    : choiceKind(column) !== undefined
      ? normalizeOptions(column.options)
      : [];
  const words = settingsOf<GridCheckboxSettings>(column).text;
  const known: FilterChoice[] =
    isBoolean && !listed
      ? [
          { value: true, label: words?.checked ?? labels.grid.checked },
          { value: false, label: words?.unchecked ?? labels.grid.unchecked },
        ]
      : options.filter((option) => option.value !== "");
  const seen = new Set<unknown>(known.map((choice) => choice.value));
  const found: FilterChoice[] = [];
  let hasEmpty = partial;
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
    if (partial) break;
    const cell = cellOf(row);
    if (isEmptyCell(cell)) hasEmpty = true;
    else if (listed) continue;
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

/** The values checked for a filter value. A plain string checks every choice whose value or label contains it. */
export function checkedChoices(
  filter: unknown,
  choices: readonly FilterChoice[],
): GridFilterChoiceValue[] {
  if (typeof filter === "string" && filter !== "") {
    const wanted = filter.toLowerCase();
    return choices
      .filter(
        ({ value, label }) =>
          value !== null && `${String(value)}\n${label}`.toLowerCase().includes(wanted),
      )
      .map(({ value }) => value);
  }
  return isFilterCondition(filter) && filter.operator === "anyOf" ? filter.values : [];
}
