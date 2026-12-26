import { cellTypeOf } from "../cellTypes/index.js";
import { defaultCellLabels, type CellLabels } from "../cellTypes/messages.js";
import type { GridColumnMeta, GridEditorKind } from "./types.js";

export { cellKind } from "../cellTypes/index.js";

export type EditorValidate = (value: unknown) => string | null;

/**
 * Default column validation for the built-in editors (GRID-016): the rule of the
 * cell type, such as a finite number or one of the options.
 *
 * A column can pass a `schema` (anything with Zod's `safeParse` shape) to override
 * the default, or a plain validate function. Gridly does not import Zod: the
 * default messages match Zod 4's.
 */
export function defaultColumnValidate(
  kind: GridEditorKind,
  column: GridColumnMeta | undefined,
  labels: CellLabels = defaultCellLabels,
): EditorValidate {
  const schema = column?.schema;
  if (schema !== undefined) {
    return (value) => {
      const result = schema.safeParse(value);
      if (result.success) return null;
      return result.error?.issues[0]?.message ?? labels.invalidValue;
    };
  }
  const type = cellTypeOf({ id: "", ...column, editor: kind });
  return (value) => type.validate(value, column, labels);
}
