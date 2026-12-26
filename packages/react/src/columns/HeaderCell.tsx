import type { PointerEvent, ReactNode } from "react";
import { isInteractiveTarget } from "../focus/domFocus.js";
import { Icon } from "./icons.js";
import { pinStyle, type ColumnLayout } from "./layout.js";

/** Grab area of the resize handle, in pixels. */
const HANDLE_WIDTH = 8;

/** The header text, or the column ID when the header is not plain text. */
export function columnName(header: ReactNode, id: string): string {
  return typeof header === "string" || typeof header === "number" ? String(header) : id;
}

/**
 * Whether a press can drag the column: anywhere on the header, the sort button
 * included, but not on its resize handle, menu button or other controls.
 */
function startsColumnDrag(target: EventTarget, cell: HTMLElement): boolean {
  // React also delivers events from portals rendered inside the header.
  if (!(target instanceof Element) || !cell.contains(target)) return false;
  if (target.closest(".gridly-resize-handle") !== null) return false;
  return target.closest(".gridly-header-sort") !== null || !isInteractiveTarget(target, cell);
}

export interface HeaderCellProps {
  id: string;
  header: ReactNode;
  icon: ReactNode;
  layout: ColumnLayout | undefined;
  /** Position among all columns; set when some columns are not in the DOM. */
  columnIndex: number | undefined;
  /** Columns before the first data column, such as the checkboxes. Default 0. */
  leadingColumns?: number;
  sorted: "asc" | "desc" | false;
  filtered: boolean;
  /** Undefined when the column cannot be sorted. */
  onSort: (() => void) | undefined;
  /** Undefined when the column has no settings. */
  onToggleMenu: (() => void) | undefined;
  menuOpen: boolean;
  /** Undefined when the user cannot unpin the column. */
  onUnpin: (() => void) | undefined;
  /** Height of the header and the visible rows, for lines that run over both. */
  viewHeight: number;
  /** Other columns scroll under this pinned column. */
  pinShadow: boolean;
  resizing: boolean;
  /** This column is being dragged to another place. */
  dragging: boolean;
  /** The edge where a dragged column would land. */
  dropSide: "left" | "right" | undefined;
  /** Undefined when the column cannot be moved. */
  onDragStart: ((event: PointerEvent<HTMLElement>) => void) | undefined;
  /** Undefined when the column cannot be resized. */
  onResizeStart: ((event: PointerEvent<HTMLElement>, cell: HTMLElement) => void) | undefined;
  onResetWidth: () => void;
}

export function HeaderCell({
  id,
  header,
  icon,
  layout,
  columnIndex,
  leadingColumns = 0,
  sorted,
  filtered,
  onSort,
  onToggleMenu,
  menuOpen,
  onUnpin,
  viewHeight,
  pinShadow,
  resizing,
  dragging,
  dropSide,
  onDragStart,
  onResizeStart,
  onResetWidth,
}: HeaderCellProps) {
  const pinned = layout?.pinned ?? null;
  const name = columnName(header, id);
  const menuLabel = [
    `${name} column options`,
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
      data-column-id={id}
      data-column-index={columnIndex}
      aria-colindex={columnIndex === undefined ? undefined : columnIndex + leadingColumns + 1}
      data-dragging={dragging ? "" : undefined}
      style={{
        position: "relative",
        // Keeps a drag from selecting the header text.
        ...(onDragStart ? { userSelect: "none", WebkitUserSelect: "none" } : {}),
        ...pinStyle(layout),
      }}
      onPointerDown={
        onDragStart
          ? (event) => {
              if (startsColumnDrag(event.target, event.currentTarget)) onDragStart(event);
            }
          : undefined
      }
      // An image in the header would start the browser's own drag instead.
      onDragStart={onDragStart ? (event) => event.preventDefault() : undefined}
      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
    >
      <div className="gridly-header-content">
        {pinned === null ? null : onUnpin ? (
          <button
            type="button"
            className="gridly-header-pin"
            aria-label={`Unpin ${name}`}
            title={`Unpin ${name}`}
            onClick={onUnpin}
          >
            <Icon name="pin" />
          </button>
        ) : (
          <span className="gridly-header-pin" aria-hidden="true">
            <Icon name="pin" />
          </span>
        )}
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
      {dropSide ? (
        <span
          className="gridly-drop-indicator"
          aria-hidden="true"
          data-edge={dropSide}
          style={{
            position: "absolute",
            top: 0,
            [dropSide]: 0,
            width: 3,
            height: viewHeight,
            background: "var(--gridly-color-active-ring, #2563eb)",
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
