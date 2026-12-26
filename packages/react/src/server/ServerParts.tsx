import { useLabels, type GridLabels } from "../labels.js";
import type { GridRowConflict } from "./useServerForm.js";

/** Widths of the grey bars, so that the rows do not look like a solid block. */
const BAR_WIDTHS = ["72%", "48%", "84%", "60%", "40%"];

/** A row that is not loaded yet. Hidden from screen readers, which hear the loading status. */
export function UnloadedRow({
  position,
  rowHeight,
  leadingColumns,
  columns,
}: {
  position: number;
  rowHeight: number;
  leadingColumns: number;
  /** Cells per row, with the placeholder of columns that are not mounted. */
  columns: number;
}) {
  return (
    <tr
      aria-hidden="true"
      data-position={position}
      className="gridly-skeleton-row"
      style={{ height: rowHeight }}
    >
      {leadingColumns > 0 ? <td className="gridly-skeleton-cell" /> : null}
      {Array.from({ length: columns }, (_, column) => (
        <td key={column} className="gridly-skeleton-cell">
          <span
            className="gridly-skeleton"
            style={{ width: BAR_WIDTHS[(position * 2 + column) % BAR_WIDTHS.length] }}
          />
        </td>
      ))}
    </tr>
  );
}

/** Above the grid while rows failed to load, so it is seen wherever the rows are scrolled to. */
export function LoadFailure({ onRetry }: { onRetry: () => void }) {
  const labels = useLabels().server;
  return (
    <div role="alert" className="gridly-load-failure">
      <span>{labels.loadFailed}</span>
      <button type="button" className="gridly-form-button" onClick={onRetry}>
        {labels.retry}
      </button>
    </div>
  );
}

/** What the summary of a form says about `form.rowConflicts`. */
export function rowConflictTexts(
  conflicts: readonly GridRowConflict<unknown>[],
  labels: GridLabels["server"],
): string[] {
  const deletedHere = conflicts.filter(({ kind }) => kind === "deleted-row-changed").length;
  const deletedThere = conflicts.length - deletedHere;
  return [
    deletedHere > 0 ? labels.deletedRowsChanged(deletedHere) : "",
    deletedThere > 0 ? labels.editedRowsDeleted(deletedThere) : "",
  ].filter((text) => text !== "");
}
