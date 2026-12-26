import type { ReactNode } from "react";

/** Widths of the grey bars, so that the rows do not look like a solid block. */
const BAR_WIDTHS = ["72%", "48%", "84%", "60%", "40%"];

/** Rows shown while the first data loads. Hidden from screen readers, which hear the status. */
export function SkeletonRows({
  count,
  rowHeight,
  leadingColumns,
  columns,
}: {
  count: number;
  rowHeight: number;
  leadingColumns: number;
  /** Cells per row, with the placeholder of columns that are not mounted. */
  columns: number;
}) {
  return Array.from({ length: count }, (_, row) => (
    <tr key={row} aria-hidden="true" className="gridly-skeleton-row" style={{ height: rowHeight }}>
      {leadingColumns > 0 ? <td className="gridly-skeleton-cell" /> : null}
      {Array.from({ length: columns }, (_, column) => (
        <td key={column} className="gridly-skeleton-cell">
          <span
            className="gridly-skeleton"
            style={{ width: BAR_WIDTHS[(row * 2 + column) % BAR_WIDTHS.length] }}
          />
        </td>
      ))}
    </tr>
  ));
}

/** What the consumer shows when there is no data at all. */
export function EmptyStateRow({
  rowIndex,
  colSpan,
  viewWidth,
  children,
}: {
  rowIndex: number;
  colSpan: number;
  /** Visible width of the grid; 0 before it is measured. */
  viewWidth: number;
  children: ReactNode;
}) {
  return (
    <tr role="row" aria-rowindex={rowIndex} className="gridly-empty-row">
      <td role="gridcell" className="gridly-empty-state" colSpan={colSpan} style={{ padding: 0 }}>
        {/* Centered in the view, not in a table that can be much wider. */}
        <div
          className="gridly-empty-state-content"
          style={{ position: "sticky", left: 0, width: viewWidth || "100%" }}
        >
          {children}
        </div>
      </td>
    </tr>
  );
}
