import { useMemo, type ReactNode, type Ref } from "react";
import { builtInContent } from "../components/CellContent.js";
import type { GridColumnMeta } from "../components/types.js";
import type { ColumnSlot } from "../columns/columnWindow.js";
import { pinStyle, type GridLayout } from "../columns/layout.js";
import { useLabels } from "../labels.js";
import { columnValues, summarize } from "./summarize.js";

/** The totals below the rows, over the rows the filters leave. */
export function SummaryRow({
  rows,
  columns,
  slots,
  layout,
  leadingColumns,
  rowIndex,
  blank,
  footerRef,
}: {
  /** The displayed rows. A new array when their values, order or filters change. */
  rows: readonly { original: unknown }[];
  columns: readonly GridColumnMeta[];
  slots: readonly ColumnSlot[];
  layout: GridLayout;
  /** 1 with the checkbox column, else 0. */
  leadingColumns: number;
  /** Place among all rows, from 1. */
  rowIndex: number;
  /** The first data is still loading, so a total of 0 would be wrong. */
  blank: boolean;
  footerRef: Ref<HTMLTableSectionElement>;
}) {
  const labels = useLabels();
  const totals = useMemo(() => {
    const data = rows.map((row) => row.original);
    const byColumn = new Map<string, ReactNode>();
    for (const column of columns) {
      const { summary } = column;
      if (summary === undefined) continue;
      if (typeof summary === "function") {
        byColumn.set(column.id, (summary as (rows: unknown[]) => ReactNode)(data));
        continue;
      }
      const total = summarize(summary, columnValues(column, data));
      if (total === null) continue;
      byColumn.set(
        column.id,
        <span className="gridly-summary-content">
          <span className="gridly-summary-kind">{labels.summary[summary]} </span>
          <span className="gridly-summary-value">
            {/* A total looks like the values of its column; a count is only a number. */}
            {summary === "count" ? total : builtInContent(column, total, labels)}
          </span>
        </span>,
      );
    }
    return byColumn;
  }, [rows, columns, labels]);

  return (
    <tfoot ref={footerRef} className="gridly-summary">
      <tr
        role="row"
        aria-rowindex={rowIndex}
        aria-label={labels.summary.row}
        className="gridly-summary-row"
      >
        {leadingColumns > 0 ? (
          <td
            role="gridcell"
            aria-colindex={1}
            className="gridly-summary-cell"
            style={{ position: "sticky", left: 0, zIndex: 2 }}
          />
        ) : null}
        {slots.map((slot) => {
          if (slot.kind === "gap") {
            return (
              <td
                key={slot.key}
                className="gridly-spacer"
                aria-hidden="true"
                style={{ padding: 0 }}
              />
            );
          }
          const column = layout.columns[slot.index];
          if (!column) return null;
          return (
            <td
              key={column.id}
              role="gridcell"
              className="gridly-summary-cell"
              data-column-index={slot.index}
              data-pinned={column.pinned ?? undefined}
              data-pin-edge={column.pinEdge ? (column.pinned ?? undefined) : undefined}
              aria-colindex={slot.index + leadingColumns + 1}
              style={pinStyle(column)}
            >
              {/* The space keeps an empty row as high as a filled one. */}
              {blank ? "\u00a0" : totals.get(column.id)}
            </td>
          );
        })}
      </tr>
    </tfoot>
  );
}
