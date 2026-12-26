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
  /** Selects these rows too, also when they are not shown. */
  add: (rowIds: readonly string[]) => void;
  /** Deselects these rows. */
  remove: (rowIds: readonly string[]) => void;
  clear: () => void;
  /** Rows got other IDs and stay selected. */
  rename: (ids: ReadonlyMap<string, string>) => void;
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
  loaded,
}: {
  value: GridRowSelectionState | undefined;
  defaultValue: GridRowSelectionState | undefined;
  onChange: ((next: GridRowSelectionState) => void) | undefined;
  /** Every row, in the order of `data`. */
  rowIds: readonly string[];
  /** The rows the filters leave, in display order. */
  shownIds: readonly string[];
  /** Given when more rows exist than are loaded, as with rows from a server. */
  loaded?:
    | {
        /** Whether these are all rows after all. */
        complete: boolean;
        /** Whether a selected row was deleted, and so is not only out of sight. */
        isDeleted: (rowId: string) => boolean;
        /** Whether every row between two shown ones is loaded. */
        isWhole: (from: number, to: number) => boolean;
        /** A click selected fewer rows than it asked for. */
        onLimited: (count: number | null) => void;
      }
    | undefined;
}): RowSelection {
  const [state, setState] = useControllableState<GridRowSelectionState>({
    value,
    defaultValue: defaultValue ?? NO_ROWS,
    onChange,
  });
  /** Where a Shift+click range starts. */
  const lastToggled = useRef<string | null>(null);
  const selected = useMemo(() => new Set(state), [state]);
  const partial = loaded !== undefined;
  /** Rows that are not loaded stay selected; nothing says that they are gone. */
  const known = (ids: ReadonlySet<string>): GridRowSelectionState => {
    const present = rowIds.filter((id) => ids.has(id));
    if (loaded === undefined || present.length === ids.size) return present;
    const presentIds = new Set(present);
    const away = [...ids].filter((id) => !presentIds.has(id) && !loaded.isDeleted(id));
    return [...present, ...away];
  };
  const selectedIds = useMemo(
    () => (selected.size === 0 ? NO_ROWS : known(selected)),
    [selected, rowIds, partial],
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
      return known(next);
    });

  return {
    selectedIds,
    isSelected: (rowId) => selected.has(rowId),
    shown: shown === "all" && loaded?.complete === false ? "some" : shown,
    toggle: (rowId, extend = false) => {
      let ids = extend ? rowsBetween(shownIds, lastToggled.current, rowId) : [rowId];
      if (
        loaded !== undefined &&
        ids.length > 1 &&
        !loaded.isWhole(shownIds.indexOf(ids[0]!), shownIds.indexOf(ids.at(-1)!))
      ) {
        ids = [rowId];
        loaded.onLimited(null);
      }
      lastToggled.current = rowId;
      change(ids, !selected.has(rowId));
    },
    toggleShown: () => {
      lastToggled.current = null;
      change(shownIds, shown !== "all");
      if (shown !== "all" && loaded?.complete === false) loaded.onLimited(shownIds.length);
    },
    add: (ids) => change(ids, true),
    remove: (ids) => change(ids, false),
    clear: () => {
      lastToggled.current = null;
      setState(NO_ROWS);
    },
    rename: (ids) => {
      const last = lastToggled.current;
      if (last !== null) lastToggled.current = ids.get(last) ?? last;
      if (![...ids.keys()].some((id) => selected.has(id))) return;
      setState((current) => known(new Set(current)).map((id) => ids.get(id) ?? id));
    },
  };
}
