import { useCallback, useEffect, useState } from "react";
import type { CellAddress } from "@gridly/core";
import { focusIsVisible, moveFocus, type FocusDirection, type FocusOrders } from "./activeCell.js";

/**
 * Gridly-owned active-cell focus hook (interaction layer).
 *
 * Focus is tracked by stable `{ rowId, columnId }` identity and is separate
 * from selection and editing state. When the focused cell leaves the visible
 * orders (row removed or filtered, column hidden) focus is lost and resets to
 * null; sorting that reorders visible rows keeps focus pinned to its identity.
 */
export function useActiveCell(orders: FocusOrders) {
  const [activeCell, setActiveCell] = useState<CellAddress | null>(null);

  const activate = useCallback((address: CellAddress) => {
    setActiveCell(address);
  }, []);

  const clear = useCallback(() => {
    setActiveCell(null);
  }, []);

  const move = useCallback(
    (direction: FocusDirection) => {
      setActiveCell((current) => (current === null ? null : moveFocus(current, direction, orders)));
    },
    [orders],
  );

  useEffect(() => {
    if (activeCell !== null && !focusIsVisible(activeCell, orders)) {
      setActiveCell(null);
    }
  }, [activeCell, orders]);

  return { activeCell, activate, move, clear };
}
