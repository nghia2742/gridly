import type { GridColumnMeta, GridEditorSettings } from "../components/types.js";

/** The settings of a column's `editor` object; see `resolveColumns`. */
export function settingsOf<T extends GridEditorSettings>(
  column: GridColumnMeta | undefined,
): Partial<T> {
  const { settings, editor } = (column ?? {}) as { settings?: unknown; editor?: unknown };
  // A column that was not resolved still has them in `editor`.
  return (settings ?? (typeof editor === "object" ? editor : {})) as Partial<T>;
}
