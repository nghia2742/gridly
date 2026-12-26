import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { GridRowSelectionContext } from "../components/types.js";
import { useLabels } from "../labels.js";

/**
 * Bar above the grid with the number of selected rows and the consumer's
 * actions. It is always there, so the grid does not jump and the count is read out.
 */
export function SelectionBar({
  selection,
  render,
  onFocusLost,
}: {
  selection: GridRowSelectionContext;
  render: (selection: GridRowSelectionContext) => ReactNode;
  /** The last selected row went away together with the button that had focus. */
  onFocusLost: () => void;
}) {
  const labels = useLabels().rowSelection;
  const barRef = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);
  const count = selection.rowIds.length;
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (count > 0 || !hadFocus.current || bar === null) return;
    hadFocus.current = false;
    const focused = bar.ownerDocument.activeElement;
    if (focused === null || focused === bar.ownerDocument.body) onFocusLost();
  }, [count]);
  return (
    <div
      ref={barRef}
      role="group"
      aria-label={labels.actions}
      className="gridly-selection-bar"
      onFocus={() => {
        hadFocus.current = true;
      }}
      onBlur={() => {
        hadFocus.current = false;
      }}
    >
      <span role="status" className="gridly-selection-count">
        {labels.count(count)}
      </span>
      {count > 0 ? render(selection) : null}
    </div>
  );
}
