import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useLabels } from "../labels.js";

/** Smallest space between the menu and the edge of the window, in pixels. */
const GAP = 4;

export interface RowMenuProps {
  /** Where the menu opens, in viewport coordinates. */
  at: { x: number; y: number };
  /** Number of rows the actions are for. */
  count: number;
  /** Number of rows an insert adds. */
  insertCount: number;
  /** New rows have no other place than the end, as with rows from a server. */
  addsAtEnd?: boolean;
  onInsert: (side: "above" | "below") => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** `returnFocus` is false when the user moved on to something else. */
  onClose: (returnFocus: boolean) => void;
}

/** The menu a right-click on a cell opens, with the actions for its rows. */
export function RowMenu({
  at,
  count,
  insertCount,
  addsAtEnd = false,
  onInsert,
  onDuplicate,
  onDelete,
  onClose,
}: RowMenuProps): ReactNode {
  const { rows: labels, server: serverLabels } = useLabels();
  const menuRef = useRef<HTMLDivElement>(null);
  const latest = useRef(onClose);
  latest.current = onClose;

  const items = (): HTMLElement[] =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  const place = () => {
    const menu = menuRef.current;
    if (menu === null) return;
    const { clientWidth, clientHeight } = menu.ownerDocument.documentElement;
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(GAP, Math.min(at.x, clientWidth - width - GAP))}px`;
    menu.style.top = `${Math.max(GAP, Math.min(at.y, clientHeight - height - GAP))}px`;
  };

  useLayoutEffect(() => {
    const menu = menuRef.current;
    // Same as the column menu: the top layer keeps it clear of the scroll container.
    if (menu !== null && typeof menu.showPopover === "function") {
      menu.popover = "manual";
      menu.showPopover();
    }
  }, []);
  useLayoutEffect(() => {
    place();
    items()[0]?.focus({ preventScroll: true });
  }, [at.x, at.y]);

  useEffect(() => {
    const doc = menuRef.current?.ownerDocument;
    const view = doc?.defaultView;
    if (!doc || !view) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    doc.addEventListener(
      "pointerdown",
      (event) => {
        if (!menuRef.current?.contains(event.target as Node)) latest.current(false);
      },
      { signal, capture: true },
    );
    view.addEventListener("resize", () => latest.current(true), { signal });
    return () => listeners.abort();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Grid shortcuts must not act on keys pressed in the menu.
    event.stopPropagation();
    const all = items();
    const current = all.indexOf(event.target as HTMLElement);
    const next = {
      ArrowDown: (current + 1) % all.length,
      ArrowUp: (current - 1 + all.length) % all.length,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      all[next]?.focus({ preventScroll: true });
    } else if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      onClose(true);
    }
  };

  const item = (label: string, onSelect: () => void) => (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className="gridly-column-menu-item"
      onClick={onSelect}
    >
      {label}
    </button>
  );
  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={labels.menu}
      className="gridly-column-menu gridly-row-menu"
      style={{ position: "fixed", right: "auto", bottom: "auto", margin: 0, zIndex: 10 }}
      onKeyDown={handleKeyDown}
      // The menu key fires this again once the menu has the focus.
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) onClose(false);
      }}
    >
      {addsAtEnd ? (
        item(serverLabels.addAtEnd(insertCount), () => onInsert("below"))
      ) : (
        <>
          {item(labels.insertAbove(insertCount), () => onInsert("above"))}
          {item(labels.insertBelow(insertCount), () => onInsert("below"))}
        </>
      )}
      {item(labels.duplicate(count), onDuplicate)}
      {item(labels.delete(count), onDelete)}
    </div>
  );
}
