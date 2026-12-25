import type { ReactNode } from "react";

/** A checklist beside a live grid, stacked where the space is narrow. */
export function TourLayout({
  checklist,
  grid,
  actions,
}: {
  checklist: ReactNode;
  grid: ReactNode;
  /** Buttons under the grid. */
  actions: ReactNode;
}) {
  return (
    <div className="@container mt-2">
      <div className="grid items-start gap-x-6 gap-y-4 @3xl:grid-cols-[260px_minmax(0,1fr)]">
        {checklist}
        <div className="flex min-w-0 flex-col gap-2">
          {grid}
          <div className="flex flex-wrap justify-end gap-2">{actions}</div>
        </div>
      </div>
    </div>
  );
}
