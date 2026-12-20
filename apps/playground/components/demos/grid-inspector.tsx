import type { ReactNode } from "react";
import type {
  CellAddress,
  GridCellSelectionState,
  GridColumnFiltersState,
  GridSortingState,
} from "@gridly/react";

function Entry({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-card px-3 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  );
}

/** Shows the controlled state a demo passes to its grid. */
export function GridInspector({
  activeCell,
  cellSelection,
  sorting,
  columnFilters,
  rowCount,
  children,
}: {
  activeCell: CellAddress | null;
  cellSelection: GridCellSelectionState;
  sorting: GridSortingState;
  columnFilters: GridColumnFiltersState;
  rowCount: number;
  children?: ReactNode;
}) {
  const range = cellSelection.at(-1);

  return (
    <aside className="flex min-w-0 flex-col gap-4 rounded-lg bg-secondary p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">Inspector</h3>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Every value below is controlled state from the public Gridly props.
        </p>
      </div>

      <dl className="flex flex-col gap-2 text-sm">
        <Entry label="Active cell">
          {activeCell === null ? "None" : `${activeCell.rowId} / ${activeCell.columnId}`}
        </Entry>
        <Entry label="Selection">
          {range
            ? `${range.anchorRowId} / ${range.anchorColumnId} → ${range.focusRowId} / ${range.focusColumnId}`
            : "None"}
        </Entry>
        <Entry label="Sorting">
          {sorting.length === 0
            ? "None"
            : sorting.map((entry) => `${entry.id} ${entry.desc ? "desc" : "asc"}`).join(", ")}
        </Entry>
        <Entry label="Filters">
          {columnFilters.length === 0
            ? "None"
            : columnFilters.map((entry) => `${entry.id}: ${String(entry.value)}`).join(", ")}
        </Entry>
        <Entry label="Rows in data">{rowCount}</Entry>
      </dl>

      {children}
    </aside>
  );
}
