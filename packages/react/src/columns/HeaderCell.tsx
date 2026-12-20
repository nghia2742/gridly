import type { PointerEvent, ReactNode } from "react";
import { pinStyle, type ColumnLayout } from "./layout.js";

/** Grab area of the resize handle, in pixels. */
const HANDLE_WIDTH = 8;

const DOTS =
  "M8 2a1.4 1.4 0 1 1 0 2.8A1.4 1.4 0 0 1 8 2Zm0 4.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Zm0 4.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Z";
const FUNNEL = "M2 3h12L9.5 8.5V13l-3-1.5v-3Z";
const PIN = "M5 2h6v1.5l-1 .5v4l2 2v1H8.6v3.5H7.4V11H4v-1l2-2V4l-1-.5Z";

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** The header text, or the column ID when the header is not plain text. */
export function columnName(header: ReactNode, id: string): string {
  return typeof header === "string" || typeof header === "number" ? String(header) : id;
}

export interface HeaderCellProps {
  id: string;
  header: ReactNode;
  layout: ColumnLayout | undefined;
  sorted: "asc" | "desc" | false;
  filtered: boolean;
  /** Undefined when the column cannot be sorted. */
  onSort: (() => void) | undefined;
  /** Undefined when the column has no settings. */
  onToggleMenu: (() => void) | undefined;
  menuOpen: boolean;
  /** Undefined when the column cannot be resized. */
  onResizeStart: ((event: PointerEvent<HTMLElement>, cell: HTMLElement) => void) | undefined;
  onResetWidth: () => void;
}

export function HeaderCell({
  id,
  header,
  layout,
  sorted,
  filtered,
  onSort,
  onToggleMenu,
  menuOpen,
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
            <span className="gridly-header-label">{header}</span>
            <span className="gridly-sort-indicator" data-sort={sorted || "none"} aria-hidden="true">
              {sorted === "asc" ? "▲" : sorted === "desc" ? "▼" : "↕"}
            </span>
          </button>
        ) : (
          <span className="gridly-header-label">{header}</span>
        )}
        {filtered || pinned !== null ? (
          <span className="gridly-header-state" aria-hidden="true">
            {filtered ? <Icon path={FUNNEL} /> : null}
            {pinned !== null ? <Icon path={PIN} /> : null}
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
            <Icon path={DOTS} />
          </button>
        ) : null}
      </div>
      {onResizeStart ? (
        // Keyboard users set the width in the column menu instead.
        <span
          className="gridly-resize-handle"
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            // The right edge of a column pinned right does not move.
            [pinned === "right" ? "left" : "right"]: 0,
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
        />
      ) : null}
    </th>
  );
}
