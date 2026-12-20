import { useCallback, useEffect } from "react";
import type { CellAddress } from "@gridly/core";
import { focusIsVisible, moveFocus, type FocusDirection, type FocusOrders } from "./activeCell.js";
import { useControllableState } from "../state/useControllableState.js";

export interface ActiveCellControl {
  /** Controlled active cell; when provided, the consumer's value is authoritative. */
  activeCell?: CellAddress | null | undefined;
  /** Initial uncontrolled active cell. Default null. */
  defaultActiveCell?: CellAddress | null | undefined;
  /** Called with the proposed next active cell (also reports uncontrolled changes). */
  onActiveCellChange?: ((next: CellAddress | null) => void) | undefined;
}

/**
 * Gridly-owned active-cell focus hook (interaction layer).
 *
 * Focus is tracked by stable `{ rowId, columnId }` identity and is separate
 * from selection and editing state. Supports controlled (authoritative
 * consumer prop) and uncontrolled (internal state seeded from
 * `defaultActiveCell`) ownership; see GRID-023. When the focused cell leaves
 * the visible orders (row removed or filtered, column hidden), uncontrolled
 * focus resets to null and reports the change; controlled focus is never
 * written internally and the Grid simply renders no active cell if the
 * consumer's value is not visible. Sorting that reorders visible rows keeps
 * focus pinned to its identity.
 */
export function useActiveCell(orders: FocusOrders, control: ActiveCellControl = {}) {
  const isControlled = control.activeCell !== undefined;
  const [activeCell, setActiveCell] = useControllableState<CellAddress | null>({
    value: control.activeCell,
    defaultValue: control.defaultActiveCell ?? null,
    onChange: control.onActiveCellChange,
  });

  const activate = useCallback(
    (address: CellAddress) => {
      setActiveCell(address);
    },
    [setActiveCell],
  );

  const clear = useCallback(() => {
    setActiveCell(null);
  }, [setActiveCell]);

  const move = useCallback(
    (direction: FocusDirection) => {
      setActiveCell((current) => (current === null ? null : moveFocus(current, direction, orders)));
    },
    [orders, setActiveCell],
  );

  useEffect(() => {
    if (isControlled) return;
    if (activeCell !== null && !focusIsVisible(activeCell, orders)) {
      setActiveCell(null);
    }
  }, [activeCell, isControlled, orders, setActiveCell]);

  return { activeCell, activate, move, clear };
}
