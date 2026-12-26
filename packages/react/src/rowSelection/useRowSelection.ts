import { useMemo, useRef } from "react";
import type { GridRowSelectionState } from "../components/types.js";
import type { RowIndex } from "../data/rowIndex.js";
import { viewIds, type RowView } from "../rowModel/view.js";
import { useControllableState } from "../state/useControllableState.js";

/** The rows from one to the other, both included, in display order; only `to` when either is gone. */
export function rowsBetween(
  rows: Pick<RowView, "idAt" | "positionOf">,
  from: string | null,
  to: string,
): readonly string[] {
  const a = from === null ? -1 : rows.positionOf(from);
  const b = rows.positionOf(to);
  if (a === -1 || b === -1) return [to];
  const start = Math.min(a, b);
  return Array.from({ length: Math.abs(a - b) + 1 }, (_, i) => rows.idAt(start + i)!);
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
  index,
  rows,
  loaded,
}: {
  value: GridRowSelectionState | undefined;
  defaultValue: GridRowSelectionState | undefined;
  onChange: ((next: GridRowSelectionState) => void) | undefined;
  /** Every row of `data`. */
  index: Pick<RowIndex<unknown>, "identity" | "indexOf">;
  /** The rows the filters leave, in display order. */
  rows: RowView;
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
    const places: { id: string; at: number }[] = [];
    const missing: string[] = [];
    for (const id of ids) {
      const at = index.indexOf(id);
      if (at === -1) missing.push(id);
      else places.push({ id, at });
    }
    const present = places.sort((a, b) => a.at - b.at).map(({ id }) => id);
    if (loaded === undefined || missing.length === 0) return present;
    return [...present, ...missing.filter((id) => !loaded.isDeleted(id))];
  };
  const selectedIds = useMemo(
    () => (selected.size === 0 ? NO_ROWS : known(selected)),
    [selected, index.identity, partial],
  );
  const shown = useMemo(() => {
    let count = 0;
    // Whichever side is smaller is walked.
    if (selected.size <= rows.count) {
      for (const id of selected) if (rows.positionOf(id) !== -1) count += 1;
    } else {
      for (let position = 0; position < rows.count; position += 1) {
        if (selected.has(rows.idAt(position)!)) count += 1;
      }
    }
    return count === 0 ? "none" : count === rows.count ? "all" : "some";
  }, [selected, rows.order, rows.from, rows.count, index.identity]);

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
      let ids = extend ? rowsBetween(rows, lastToggled.current, rowId) : [rowId];
      if (
        loaded !== undefined &&
        ids.length > 1 &&
        !loaded.isWhole(rows.positionOf(ids[0]!), rows.positionOf(ids.at(-1)!))
      ) {
        ids = [rowId];
        loaded.onLimited(null);
      }
      lastToggled.current = rowId;
      change(ids, !selected.has(rowId));
    },
    toggleShown: () => {
      lastToggled.current = null;
      change(viewIds(rows), shown !== "all");
      if (shown !== "all" && loaded?.complete === false) loaded.onLimited(rows.count);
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
