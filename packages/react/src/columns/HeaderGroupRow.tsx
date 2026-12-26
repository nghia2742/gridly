import type { ReactNode } from "react";
import type { HeaderGroupSpan } from "./headerGroups.js";

/** The row of group names above the column headers. */
export function HeaderGroupRow({
  spans,
  leadingCell,
  leadingColumns,
  pinnedLeft,
  pinShadow,
}: {
  spans: readonly HeaderGroupSpan[];
  /** The select-all cell, which covers both header rows. */
  leadingCell: ReactNode;
  leadingColumns: number;
  /** Width covered by what stays at the left edge. */
  pinnedLeft: number;
  /** Other columns scroll under the pinned ones. */
  pinShadow: boolean;
}) {
  return (
    <tr role="row" aria-rowindex={1} className="gridly-header-row gridly-header-group-row">
      {leadingCell}
      {spans.map((span) => {
        if (span.kind === "gap") {
          return (
            <th
              key={span.key}
              className="gridly-spacer"
              aria-hidden="true"
              style={{ padding: 0 }}
            />
          );
        }
        const shared = {
          colSpan: span.count > 1 ? span.count : undefined,
          "aria-colindex": span.index + leadingColumns + 1,
          "data-pinned": span.pinned ?? undefined,
          "data-pin-edge": span.pinEdge ? (span.pinned ?? undefined) : undefined,
          style: span.pinned
            ? ({ position: "sticky", [span.pinned]: span.offset, zIndex: 2 } as const)
            : undefined,
        };
        const shadow =
          pinShadow && span.pinEdge && span.pinned !== null ? (
            <span
              className="gridly-pin-shadow"
              aria-hidden="true"
              data-edge={span.pinned === "right" ? "left" : "right"}
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                [span.pinned === "right" ? "right" : "left"]: "100%",
                pointerEvents: "none",
              }}
            />
          ) : null;
        if (span.kind === "blank") {
          return (
            <td key={span.key} role="gridcell" className="gridly-header-group-blank" {...shared}>
              {shadow}
            </td>
          );
        }
        return (
          <th
            key={span.key}
            scope="colgroup"
            role="columnheader"
            aria-colspan={span.count > 1 ? span.count : undefined}
            className="gridly-header-group"
            title={span.label}
            {...shared}
          >
            <span
              className="gridly-header-group-label"
              // The name stays in view while the columns of a wide group scroll.
              style={
                span.pinned === null
                  ? {
                      position: "sticky",
                      left: `calc(${pinnedLeft}px + var(--gridly-spacing-cell-x, 8px))`,
                    }
                  : undefined
              }
            >
              {span.label}
            </span>
            {shadow}
          </th>
        );
      })}
    </tr>
  );
}
