import type { ReactNode } from "react";
import { normalizeOptions, optionLabel } from "../editing/options.js";
import type { GridLabels } from "../labels.js";
import type { GridColumnMeta } from "./types.js";

/** What a cell shows when its column has no `cell` renderer. */
export function builtInContent(
  column: GridColumnMeta | undefined,
  value: unknown,
  labels: GridLabels,
): ReactNode {
  if (column?.editor === "checkbox" && typeof value === "boolean") {
    return (
      <span
        className="gridly-checkbox"
        role="img"
        aria-label={value ? labels.grid.checked : labels.grid.unchecked}
        data-checked={value ? "true" : "false"}
      />
    );
  }
  if (column?.editor === "select") return optionLabel(normalizeOptions(column.options), value);
  return value as ReactNode;
}
