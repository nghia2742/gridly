import { memo, type CSSProperties, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import type * as React from "react";
import type { ColumnLayout } from "../columns/layout.js";
import { pinStyle } from "../columns/layout.js";
import { builtInContent } from "./CellContent.js";
import { CellError, MessageInset } from "./EditorError.js";
import type { CellProps } from "./rowTypes.js";

/** Facts about one cell, as bits, so that a row compares them cheaply. */
export const CELL_SELECTED = 1;
export const CELL_MATCH = 2;
export const CELL_FILL_TARGET = 4;
export const CELL_CHANGED = 8;
export const CELL_PENDING = 16;

/**
 * Dragging over data cells selects a Gridly range, so the browser's own text
 * selection is turned off. Inline so it also works without the stylesheet;
 * editing cells never get it.
 */
const CELL_STYLE: CSSProperties = {
  userSelect: "none",
  WebkitUserSelect: "none",
  // No callout or magnifier when a finger rests on a cell.
  WebkitTouchCallout: "none",
  // Scrolling and pinch zoom stay; double tap is the gesture that edits.
  touchAction: "manipulation",
};

/** Inline so the handle also works without the stylesheet; its color is a theme token. */
const FILL_HANDLE_STYLE: CSSProperties = {
  position: "absolute",
  right: 0,
  bottom: 0,
  width: 8,
  height: 8,
  cursor: "crosshair",
  // Dragging the handle by touch must not pan the grid.
  touchAction: "none",
  background: "var(--gridly-color-fill-handle, #2563eb)",
};

const stopEvent = (event: MouseEvent) => event.stopPropagation();

/** What every cell of a column says about where it is. */
export function pinProps(
  shape: { indexed: boolean; leadingColumns: number },
  columnIndex: number,
  at?: ColumnLayout,
) {
  const pinned = at?.pinned ?? undefined;
  return {
    "data-pinned": pinned,
    "data-pin-edge": at?.pinEdge ? pinned : undefined,
    // Columns left out of the DOM make the position in the row useless as an index.
    ...(shape.indexed
      ? {
          "data-column-index": columnIndex,
          "aria-colindex": columnIndex + shape.leadingColumns + 1,
        }
      : {}),
  };
}

function Cell<TData>({
  shape,
  api,
  row,
  rowId,
  rowIndex,
  columnIndex,
  flags,
  error,
  isActive,
  isTabStop,
  hasFillHandle,
  editing,
}: CellProps<TData>): ReactNode {
  const columnId = shape.columnIds[columnIndex]!;
  const column = shape.byId.get(columnId);
  const cellLayout = shape.layout[columnIndex];
  const pinned = cellLayout?.pinned ?? undefined;
  // What a message of this cell must stay clear of when it scrolls sideways.
  const messageInset = pinned ? null : shape.pinnedWidth;
  const position = pinProps(shape, columnIndex, cellLayout);
  const value = api.current.readValue(row, column);
  if (editing !== null) {
    return editing.render({
      row,
      rowId,
      columnId,
      column,
      value,
      cellLayout,
      messageInset,
      position,
    });
  }
  const isSelected = (flags & CELL_SELECTED) !== 0;
  const changed = (flags & CELL_CHANGED) !== 0;
  const pending = (flags & CELL_PENDING) !== 0;
  const errorId =
    error !== undefined && isActive
      ? `${shape.errorIdPrefix}-error-${rowIndex}-${columnIndex}`
      : undefined;
  const classes = [
    "gridly-cell",
    pinned ? "gridly-cell-pinned" : undefined,
    changed ? "gridly-cell-changed" : undefined,
    error !== undefined ? "gridly-cell-invalid" : undefined,
    pending ? "gridly-cell-pending" : undefined,
    flags & CELL_MATCH ? "gridly-cell-match" : undefined,
    isActive ? "gridly-cell-active" : undefined,
    isSelected ? "gridly-cell-selected" : undefined,
    flags & CELL_FILL_TARGET ? "gridly-cell-fill-target" : undefined,
  ]
    .filter(Boolean)
    .join(" ");
  const content = column?.cell
    ? column.cell({
        value,
        row,
        rowId,
        columnId,
        column,
        isActive,
        isSelected,
      })
    : builtInContent(column, value, shape.labels);
  const address = { rowId, columnId };
  return (
    <td
      role="gridcell"
      className={classes}
      {...position}
      style={{
        ...CELL_STYLE,
        // The fill handle and the error message are positioned against their cell.
        ...(hasFillHandle || errorId !== undefined ? { position: "relative" } : {}),
        ...pinStyle(cellLayout),
        // Above the pinned cells of the next rows, so its message is readable.
        ...(errorId !== undefined ? { overflow: "visible", ...(pinned ? { zIndex: 3 } : {}) } : {}),
      }}
      tabIndex={isTabStop ? 0 : -1}
      aria-current={isActive ? "true" : undefined}
      aria-selected={isSelected}
      aria-invalid={error !== undefined ? true : undefined}
      aria-describedby={errorId}
      aria-busy={pending ? true : undefined}
      onFocus={(event: FocusEvent<HTMLTableCellElement>) => api.current.focus(event, address)}
      onMouseDown={(event) => api.current.mouseDown(event, address, isSelected)}
      onMouseEnter={() => api.current.mouseEnter(address)}
      onPointerDown={(event: React.PointerEvent<HTMLTableCellElement>) =>
        api.current.pointerDown(event, address)
      }
      onClick={(event) => api.current.click(event, address)}
      onDoubleClick={() => api.current.doubleClick(address)}
      onContextMenu={(event) => api.current.contextMenu(event, address)}
    >
      {content}
      {errorId !== undefined ? (
        <MessageInset.Provider value={messageInset}>
          <CellError id={errorId} message={error ?? ""} />
        </MessageInset.Provider>
      ) : null}
      {hasFillHandle ? (
        <span
          className="gridly-fill-handle"
          style={FILL_HANDLE_STYLE}
          aria-hidden="true"
          onPointerDown={(event) => api.current.startFill(event)}
          // Keeps DOM focus where it is, and the press from selecting this cell.
          onMouseDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={stopEvent}
          onDoubleClick={stopEvent}
        />
      ) : null}
    </td>
  );
}

/** Renders again only when something it shows changes. */
export const GridCell = memo(Cell) as typeof Cell;
