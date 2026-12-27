import type {
  GridColumnOrderState,
  GridColumnPinningState,
  GridColumnVisibilityState,
} from "../components/types.js";

/**
 * IDs of the shown columns from left to right: those pinned left in pinning order, then the
 * others in column order, then those pinned right.
 */
export function shownColumnIds(
  columns: readonly { id: string }[],
  order: GridColumnOrderState,
  visibility: GridColumnVisibilityState,
  pinning: GridColumnPinningState,
): string[] {
  const all = new Set(columns.map((column) => column.id));
  const ordered = [...new Set([...order.filter((id) => all.has(id)), ...all])];
  const shown = new Set(ordered.filter((id) => visibility[id] ?? true));
  const pinned = new Set([...pinning.left, ...pinning.right]);
  return [
    ...pinning.left.filter((id) => shown.has(id)),
    ...[...shown].filter((id) => !pinned.has(id)),
    ...pinning.right.filter((id) => shown.has(id)),
  ];
}
