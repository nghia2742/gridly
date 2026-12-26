import type { GridColumnMeta, GridEditorKind } from "../components/types.js";
import { checkboxType } from "./checkbox.js";
import { dateTimeType, dateType } from "./date.js";
import { emailType, linkType } from "./link.js";
import { multiSelectType } from "./multiSelect.js";
import { numberType } from "./number.js";
import { selectType } from "./select.js";
import { longTextType, textType } from "./text.js";
import type { CellType, ValueKind } from "./types.js";

/** Every built-in cell type, by the `editor` of its column. */
const cellTypes: Record<GridEditorKind, CellType> = {
  text: textType,
  longtext: longTextType,
  number: numberType,
  date: dateType,
  datetime: dateTimeType,
  select: selectType,
  multiselect: multiSelectType,
  checkbox: checkboxType,
  link: linkType,
  email: emailType,
};

/**
 * Value kind of a cell: the column's `editor`, `number` for a column with a number
 * `format`, or else inferred from the cell's current value. Editing, cut and paste share it so they agree.
 */
export function cellKind(
  column: Pick<GridColumnMeta, "editor" | "format"> | undefined,
  currentValue: unknown,
): GridEditorKind {
  if (column?.editor !== undefined) return column.editor;
  return column?.format !== undefined || typeof currentValue === "number" ? "number" : "text";
}

/** The definition behind a cell; `currentValue` decides when the column has no `editor`. */
export function cellTypeOf(column: GridColumnMeta | undefined, currentValue?: unknown): CellType {
  return cellTypes[cellKind(column, currentValue)];
}

/**
 * How the values of a column compare. A `select` is a `list` too: its values
 * come from a fixed set. `sample` is any value of the column, for one without an `editor`.
 */
export function valueKindOf(column: GridColumnMeta | undefined, sample?: unknown): ValueKind {
  return cellTypeOf(column, sample).valueKind;
}

/** What the table needs to sort a column whose type has an order of its own. */
export function columnSort(column: GridColumnMeta) {
  const { compare } = cellTypeOf(column);
  if (compare === undefined) return {};
  type Row = { getValue: (columnId: string) => unknown };
  return {
    sortFn: (a: Row, b: Row, id: string) => compare(a.getValue(id), b.getValue(id), column),
    sortDescFirst: false,
  };
}
