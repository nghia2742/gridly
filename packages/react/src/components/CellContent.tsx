import type { ReactNode } from "react";
import { cellTypeOf } from "../cellTypes/index.js";
import type { GridLabels } from "../labels.js";
import type { GridColumnMeta } from "./types.js";

/** What a cell shows when its column has no `cell` renderer. */
export function builtInContent(
  column: GridColumnMeta | undefined,
  value: unknown,
  labels: GridLabels,
): ReactNode {
  return cellTypeOf(column, value).format(value, column, labels);
}
