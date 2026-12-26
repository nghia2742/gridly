import type { ReactNode } from "react";
import type {
  CellAddress,
  GridCellSelectionState,
  GridColumnFiltersState,
  GridColumnPinningState,
  GridColumnVisibilityState,
  GridSortingState,
} from "@niano/gridly";

function Entry({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 gap-1.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium break-words">{children}</dd>
    </div>
  );
}

const listed = (entries: string[]) => (entries.length === 0 ? "None" : entries.join(", "));

/** A filter value on one line: typed text, checked values, or a condition with its values. */
function filterText(value: unknown): string {
  if (typeof value !== "object" || value === null) return String(value);
  const { operator, ...rest } = value as Record<string, unknown>;
  const values = Object.values(rest).flat().join(", ");
  return operator === "anyOf" ? values : `${String(operator)} ${values}`.trim();
}

/** One line under a demo grid with the controlled state passed to it. */
export function GridInspector({
  activeCell,
  cellSelection,
  sorting,
  columnFilters,
  columnPinning,
  columnVisibility,
  rowCount,
}: {
  activeCell: CellAddress | null;
  cellSelection: GridCellSelectionState;
  sorting: GridSortingState;
  columnFilters: GridColumnFiltersState;
  columnPinning?: GridColumnPinningState;
  columnVisibility?: GridColumnVisibilityState;
  rowCount: number;
}) {
  const range = cellSelection.at(-1);

  return (
    <aside aria-label="Grid state" className="rounded-lg bg-secondary px-3 py-2">
      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        <Entry label="Active cell">
          {activeCell === null ? "None" : `${activeCell.rowId} / ${activeCell.columnId}`}
        </Entry>
        <Entry label="Selection">
          {range
            ? `${range.anchorRowId} / ${range.anchorColumnId} → ${range.focusRowId} / ${range.focusColumnId}`
            : "None"}
        </Entry>
        <Entry label="Sorting">
          {listed(sorting.map((entry) => `${entry.id} ${entry.desc ? "desc" : "asc"}`))}
        </Entry>
        <Entry label="Filters">
          {listed(columnFilters.map((entry) => `${entry.id}: ${filterText(entry.value)}`))}
        </Entry>
        {columnPinning ? (
          <Entry label="Pinned">
            {listed([
              ...columnPinning.left.map((id) => `${id} left`),
              ...columnPinning.right.map((id) => `${id} right`),
            ])}
          </Entry>
        ) : null}
        {columnVisibility ? (
          <Entry label="Hidden">
            {listed(
              Object.entries(columnVisibility)
                .filter(([, visible]) => !visible)
                .map(([id]) => id),
            )}
          </Entry>
        ) : null}
        <Entry label="Rows">{rowCount.toLocaleString("en-US")}</Entry>
      </dl>
    </aside>
  );
}
