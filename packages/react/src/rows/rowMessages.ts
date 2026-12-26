import type { GridLabels } from "../labels.js";
import type { GridRowsRejectReason } from "./newRows.js";

/** What the grid shows when rows could not be added or deleted. */
export function rejectMessage(reason: GridRowsRejectReason, labels: GridLabels): string {
  if (reason === "duplicate-id") return labels.rows.duplicateId;
  if (reason === "invalid-id") return labels.rows.invalidId;
  return labels.rows.failed;
}
