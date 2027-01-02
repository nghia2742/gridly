import type { GridColumnMeta, GridEditorKind } from "../components/types.js";
import { checkboxType } from "./checkbox.js";
import { dateTimeType, dateType } from "./date.js";
import { durationType } from "./duration.js";
import { fileType } from "./file.js";
import { emailType, linkType } from "./link.js";
import { multiSelectType } from "./multiSelect.js";
import { numberType } from "./number.js";
import { personTypeOf } from "./person.js";
import { phoneType } from "./phone.js";
import { ratingType } from "./rating.js";
import { selectType } from "./select.js";
import { longTextType, textType } from "./text.js";
import { timeType } from "./time.js";
import type { CellType, ValueKind } from "./types.js";

/** Every built-in cell type, by the `editor` of its column. */
const cellTypes: Record<Exclude<GridEditorKind, "person">, CellType> = {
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
  time: timeType,
  phone: phoneType,
  duration: durationType,
  rating: ratingType,
  file: fileType,
};

/**
 * Value kind of a cell: the column's `editor`, `number` for a column with a number
 * `format`, or else inferred from the cell's current value. Editing, cut and paste share it so they agree.
 */
export function cellKind(
  column: Pick<GridColumnMeta, "editor" | "format"> | undefined,
  currentValue: unknown,
): GridEditorKind {
  const editor = column?.editor;
  if (editor !== undefined) return typeof editor === "string" ? editor : editor.type;
  return column?.format !== undefined || typeof currentValue === "number" ? "number" : "text";
}

/** The definition behind a cell; `currentValue` decides when the column has no `editor`. */
export function cellTypeOf(column: GridColumnMeta | undefined, currentValue?: unknown): CellType {
  const kind = cellKind(column, currentValue);
  return kind === "person" ? personTypeOf(column) : cellTypes[kind];
}

/**
 * How the values of a column compare. A `select` is a `list` too: its values
 * come from a fixed set. `sample` is any value of the column, for one without an `editor`.
 */
export function valueKindOf(column: GridColumnMeta | undefined, sample?: unknown): ValueKind {
  return cellTypeOf(column, sample).valueKind;
}
