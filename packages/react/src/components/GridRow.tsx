import { memo, type ReactNode } from "react";
import { SelectRowCell } from "../rowSelection/SelectCells.js";
import { GridCell } from "./GridCell.js";
import type { RowProps } from "./rowTypes.js";

function Row<TData>({
  shape,
  api,
  measure,
  row,
  rowId,
  rowIndex,
  position,
  ariaRowIndex,
  place,
  ticked,
  flags,
  errors,
  activeColumn,
  tabColumn,
  fillColumn,
  editing,
}: RowProps<TData>): ReactNode {
  return (
    <tr
      ref={measure}
      data-index={rowIndex}
      data-position={position}
      role="row"
      aria-rowindex={ariaRowIndex}
      className={ticked ? "gridly-row gridly-row-selected" : "gridly-row"}
      aria-selected={ticked}
      // Cells without text have no line of their own to hold the row open.
      style={{ height: shape.cells.rowHeight }}
    >
      {ticked !== undefined ? (
        <SelectRowCell
          place={place}
          selected={ticked}
          onToggle={(extend) => api.current.toggleRow(rowId, extend)}
        />
      ) : null}
      {shape.slots.map((slot, at) => {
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
        const columnId = shape.cells.columnIds[slot.index];
        if (columnId === undefined) return null;
        return (
          <GridCell
            key={`cell-${columnId}`}
            shape={shape.cells}
            api={api}
            row={row}
            rowId={rowId}
            rowIndex={rowIndex}
            columnIndex={slot.index}
            flags={flags[at] ?? 0}
            error={errors?.[at]}
            isActive={activeColumn === columnId}
            isTabStop={tabColumn === columnId}
            hasFillHandle={fillColumn === slot.index}
            editing={editing?.columnIndex === slot.index ? editing : null}
          />
        );
      })}
    </tr>
  );
}

const sameList = (a: readonly unknown[] | null, b: readonly unknown[] | null) =>
  a === b ||
  (a !== null && b !== null && a.length === b.length && a.every((value, at) => value === b[at]));

/** Every prop is compared by identity, except the lists, which are compared by content. */
function same<TData>(before: RowProps<TData>, after: RowProps<TData>): boolean {
  for (const key in after) {
    const name = key as keyof RowProps<TData>;
    if (name === "flags" || name === "errors") {
      if (!sameList(before[name], after[name])) return false;
    } else if (!Object.is(before[name], after[name])) return false;
  }
  return true;
}

/** A row renders again only when something it shows changes. */
export const GridRow = memo(Row, same) as unknown as typeof Row;
