import type { PointerEvent, ReactNode } from "react";
import { Icon } from "./icons.js";
import { pinStyle, type ColumnLayout } from "./layout.js";

/** Grab area of the resize handle, in pixels. */
const HANDLE_WIDTH = 8;

/** The header text, or the column ID when the header is not plain text. */
export function columnName(header: ReactNode, id: string): string {
  return typeof header === "string" || typeof header === "number" ? String(header) : id;
}

export interface HeaderCellProps {
  id: string;
  header: ReactNode;
  icon: ReactNode;
  layout: ColumnLayout | undefined;
  sorted: "asc" | "desc" | false;
  filtered: boolean;
  /** Undefined when the column cannot be sorted. */
  onSort: (() => void) | undefined;
  /** Undefined when the column has no settings. */
  onToggleMenu: (() => void) | undefined;
  menuOpen: boolean;
  /** Height of the header and the visible rows, for lines that run over both. */
  viewHeight: number;
  /** Other columns scroll under this pinned column. */
  pinShadow: boolean;
  resizing: boolean;
  /** Undefined when the column cannot be resized. */
  onResizeStart: ((event: PointerEvent<HTMLElement>, cell: HTMLElement) => void) | undefined;
  onResetWidth: () => void;
}

export function HeaderCell({
  id,
  header,
  icon,
  layout,
  sorted,
  filtered,
  onSort,
  onToggleMenu,
  menuOpen,
  viewHeight,
  pinShadow,
  resizing,
  onResizeStart,
  onResetWidth,
}: HeaderCellProps) {
  const pinned = layout?.pinned ?? null;
  const menuLabel = [
    `${columnName(header, id)} column options`,
    filtered ? "filtered" : null,
    pinned !== null ? `pinned ${pinned}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const label = (
    <>
      {icon != null ? (
        <span className="gridly-header-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="gridly-header-label">{header}</span>
    </>
  );
  const edge = pinned === "right" ? "left" : "right";

  return (
    <th
      scope="col"
      role="columnheader"
      className={pinned ? "gridly-header-cell gridly-header-cell-pinned" : "gridly-header-cell"}
      data-pin-edge={layout?.pinEdge ? (pinned ?? undefined) : undefined}
      style={{ position: "relative", ...pinStyle(layout) }}
      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
    >
      <div className="gridly-header-content">
        {onSort ? (
          <button type="button" className="gridly-header-sort" onClick={onSort}>
            {label}
            <span className="gridly-sort-indicator" data-sort={sorted || "none"} aria-hidden="true">
              <Icon
                name={sorted === "asc" ? "sortAsc" : sorted === "desc" ? "sortDesc" : "sortNone"}
              />
            </span>
          </button>
        ) : (
          label
        )}
        {filtered ? (
          <span className="gridly-header-state" aria-hidden="true">
            <Icon name="filter" />
          </span>
        ) : null}
        {onToggleMenu ? (
          <button
            type="button"
            className="gridly-column-menu-button"
            data-column-menu={id}
            aria-label={menuLabel}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            onClick={onToggleMenu}
          >
            <Icon name="menu" />
          </button>
        ) : null}
      </div>
      {pinShadow ? (
        <span
          className="gridly-pin-shadow"
          aria-hidden="true"
          data-edge={edge}
          style={{
            position: "absolute",
            top: 0,
            [pinned === "right" ? "right" : "left"]: "100%",
            height: viewHeight,
            pointerEvents: "none",
          }}
        />
      ) : null}
      {onResizeStart ? (
        // Keyboard users set the width in the column menu instead.
        <span
          className="gridly-resize-handle"
          aria-hidden="true"
          data-edge={edge}
          data-resizing={resizing ? "" : undefined}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            // The right edge of a column pinned right does not move.
            [edge]: 0,
            width: HANDLE_WIDTH,
            cursor: "col-resize",
            touchAction: "none",
          }}
          onPointerDown={(event) => {
            const cell = event.currentTarget.closest("th");
            if (cell !== null) onResizeStart(event, cell);
          }}
          // Keeps the drag from selecting header text.
          onMouseDown={(event) => event.preventDefault()}
          onDoubleClick={onResetWidth}
        >
          {resizing ? (
            <>
              <span
                className="gridly-resize-guide"
                style={{
                  position: "absolute",
                  top: 0,
                  [edge]: 0,
                  height: viewHeight,
                  pointerEvents: "none",
                }}
              />
              <span
                className="gridly-resize-size"
                style={{
                  position: "absolute",
                  top: "100%",
                  [edge]: 0,
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                }}
              >
                {layout?.width} px
              </span>
            </>
          ) : null}
        </span>
      ) : null}
    </th>
  );
}
