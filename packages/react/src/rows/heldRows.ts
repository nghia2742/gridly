import { useRef, useState } from "react";
import type { GridColumnFiltersState, GridSortingState } from "../components/types.js";
import { sameValue } from "../rowModel/values.js";

interface HeldState {
  ids: readonly string[];
  /** The sort and filters the rows were added under. */
  sorting: GridSortingState;
  filters: GridColumnFiltersState;
}

const NONE: readonly string[] = [];

/**
 * Rows added while the grid is sorted or filtered. They stand at the end until
 * the sort or the filters change; otherwise a new, still empty row would jump
 * away or vanish the moment it is added.
 */
export function useHeldRows(sorting: GridSortingState, filters: GridColumnFiltersState) {
  const [held, setHeld] = useState<HeldState>({ ids: NONE, sorting, filters });
  const latest = useRef({ sorting, filters });
  latest.current = { sorting, filters };
  const isCurrent = (state: HeldState, now: { sorting: unknown; filters: unknown }) =>
    sameValue(state.sorting, now.sorting) && sameValue(state.filters, now.filters);

  const current = held.ids.length === 0 || isCurrent(held, { sorting, filters });
  // Let go for good, so that going back to the first sort does not hold them again.
  if (!current) setHeld({ ids: NONE, sorting, filters });

  return {
    ids: current ? held.ids : NONE,
    hold: (rowIds: readonly string[]) =>
      setHeld((state) => ({
        ...latest.current,
        ids: [...new Set([...(isCurrent(state, latest.current) ? state.ids : NONE), ...rowIds])],
      })),
    rename: (ids: ReadonlyMap<string, string>) =>
      setHeld((state) => ({ ...state, ids: state.ids.map((id) => ids.get(id) ?? id) })),
  };
}
