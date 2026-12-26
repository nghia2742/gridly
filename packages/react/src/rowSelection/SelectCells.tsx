import { useLayoutEffect, type CSSProperties, type MouseEvent, type Ref } from "react";
import { useLabels } from "../labels.js";
import type { RowSelection } from "./useRowSelection.js";

/** Width of the checkbox column, in pixels: a full target for a finger. */
export const SELECT_COLUMN_WIDTH = 44;

/** Inline like the pinned columns, so it stays in view without the stylesheet too. */
const STICKY: CSSProperties = { position: "sticky", left: 0, zIndex: 2, textAlign: "center" };

/** A press anywhere in the cell counts, and leaves the focus on the active cell. */
const onCell = (toggle: (extend: boolean) => void) => ({
  onMouseDown: (event: MouseEvent) => event.preventDefault(),
  onClick: (event: MouseEvent) => {
    if (!(event.target instanceof HTMLInputElement)) toggle(event.shiftKey);
  },
});

/** Header checkbox: every row the filters leave. */
export function SelectAllCell({
  shown,
  rowSpan,
  disabled,
  inputRef,
  onToggle,
}: {
  shown: RowSelection["shown"];
  rowSpan: number;
  disabled: boolean;
  // Not `RefObject`: the types of React 18 and 19 disagree on it.
  inputRef: { readonly current: HTMLInputElement | null };
  onToggle: () => void;
}) {
  const labels = useLabels().rowSelection;
  // `indeterminate` exists only as a property, and the browser clears it on each click.
  const markPartial = () => {
    if (inputRef.current !== null) inputRef.current.indeterminate = shown === "some";
  };
  useLayoutEffect(markPartial);
  return (
    <th
      scope="col"
      role="columnheader"
      className="gridly-select-header"
      rowSpan={rowSpan > 1 ? rowSpan : undefined}
      aria-colindex={1}
      style={STICKY}
      onClick={(event) => {
        if (!disabled && !(event.target instanceof HTMLInputElement)) onToggle();
      }}
    >
      <input
        ref={inputRef as Ref<HTMLInputElement>}
        type="checkbox"
        className="gridly-select-box"
        aria-label={labels.selectAll}
        checked={shown === "all"}
        disabled={disabled}
        onChange={() => {
          onToggle();
          // A controlled owner can keep its state, and then nothing renders again.
          markPartial();
        }}
      />
    </th>
  );
}

/** Checkbox of one row. Tab skips it: Shift+Space on a cell of the row does the same. */
export function SelectRowCell({
  place,
  selected,
  onToggle,
}: {
  /** Displayed position, from 1. */
  place: number;
  selected: boolean;
  onToggle: (extend: boolean) => void;
}) {
  const labels = useLabels().rowSelection;
  return (
    <td
      role="gridcell"
      className="gridly-select-cell"
      aria-colindex={1}
      style={STICKY}
      {...onCell(onToggle)}
    >
      <input
        type="checkbox"
        className="gridly-select-box"
        tabIndex={-1}
        aria-label={labels.selectRow(place)}
        checked={selected}
        onChange={(event) => onToggle((event.nativeEvent as globalThis.MouseEvent).shiftKey)}
      />
    </td>
  );
}
