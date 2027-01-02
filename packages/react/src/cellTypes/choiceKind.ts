import type { GridColumnMeta, GridPersonSettings } from "../components/types.js";
import { settingsOf } from "./settings.js";

/**
 * Whether a column holds choices of a list, which it shows by their labels: `"one"` per cell or
 * `"many"`. Filters, find, replace and fill read labels through this.
 */
export function choiceKind(column: GridColumnMeta | undefined): "one" | "many" | undefined {
  if (column?.editor === "select") return "one";
  if (column?.editor === "multiselect") return "many";
  if (column?.editor !== "person") return undefined;
  return settingsOf<GridPersonSettings>(column).multiple === true ? "many" : "one";
}
