import { useMemo, useRef } from "react";
import type { GridRowSelectionState } from "../components/types.js";
import { useControllableState } from "../state/useControllableState.js";

/** The rows from one to the other, both included, in display order; only `to` when either is gone. */
export function rowsBetween(
  shownIds: readonly string[],
  from: string | null,
  to: string,
): readonly string[] {
  const a = from === null ? -1 : shownIds.indexOf(from);
  const b = shownIds.indexOf(to);
  if (a === -1 || b === -1) return [to];
  return shownIds.slice(Math.min(a, b), Math.max(a, b) + 1);
}

export interface RowSelection {
  /** Selected rows that exist, in the order of `data`. */
  selectedIds: GridRowSelectionState;
  isSelected: (rowId: string) => boolean;
  /** State of the header checkbox, over the rows the filters leave. */
  shown: "all" | "some" | "none";
  /** Flips one row. `extend` gives every row since the last one flipped the same state. */
  toggle: (rowId: string, extend?: boolean) => void;
  /** Selects the shown rows, or deselects them when all are selected. Filtered-out rows stay as they are. */
  toggleShown: () => void;
  clear: () => void;
}

const NO_ROWS: GridRowSelectionState = [];

/**
 * The selected rows, by row ID, so they survive sorting and filtering. IDs that
 * are not in the data are left out of everything that is reported, but the state
 * is not changed for them: a row that comes back (undo, a reload) is selected again.
 */
export function useRowSelection({
  value,
  defaultValue,
  onChange,
  rowIds,
  shownIds,
}: {
  value: GridRowSelectionState | undefined;
  defaultValue: GridRowSelectionState | undefined;
  onChange: ((next: GridRowSelectionState) => void) | undefined;
  /** Every row, in the order of `data`. */
  rowIds: readonly string[];
  /** The rows the filters leave, in display order. */
  shownIds: readonly string[];
}): RowSelection {
  const [state, setState] = useControllableState<GridRowSelectionState>({
    value,
    defaultValue: defaultValue ?? NO_ROWS,
    onChange,
  });
  /** Where a Shift+click range starts. */
  const lastToggled = useRef<string | null>(null);
  const selected = useMemo(() => new Set(state), [state]);
  const selectedIds = useMemo(
    () => (selected.size === 0 ? NO_ROWS : rowIds.filter((id) => selected.has(id))),
    [selected, rowIds],
  );
  const shown = useMemo(() => {
    const count = selected.size === 0 ? 0 : shownIds.filter((id) => selected.has(id)).length;
    return count === 0 ? "none" : count === shownIds.length ? "all" : "some";
  }, [selected, shownIds]);

  const change = (ids: readonly string[], select: boolean) =>
    setState((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (select) next.add(id);
        else next.delete(id);
      }
      return rowIds.filter((id) => next.has(id));
    });

  return {
    selectedIds,
    isSelected: (rowId) => selected.has(rowId),
    shown,
    toggle: (rowId, extend = false) => {
      const ids = extend ? rowsBetween(shownIds, lastToggled.current, rowId) : [rowId];
      lastToggled.current = rowId;
      change(ids, !selected.has(rowId));
    },
    toggleShown: () => {
      lastToggled.current = null;
      change(shownIds, shown !== "all");
    },
    clear: () => {
      lastToggled.current = null;
      setState(NO_ROWS);
    },
  };
}
