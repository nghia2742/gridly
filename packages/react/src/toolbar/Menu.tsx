import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

/** Smallest space between the menu and the edge of the window, in pixels. */
const GAP = 4;

export interface MenuEntry {
  id: string;
  label: string;
  icon?: ReactNode;
  /** The shortcut, as shown. */
  hint?: string;
  disabled?: boolean;
  danger?: boolean;
  onSelect: () => void;
}

export interface MenuProps {
  /** Where the menu opens, in viewport coordinates. */
  at: { x: number; y: number };
  label: string;
  className?: string;
  /** Buttons side by side at the top. */
  quick?: readonly MenuEntry[];
  /** The other items; a separator stands between two groups. */
  groups: readonly (readonly MenuEntry[])[];
  /** The button that opened the menu: it closes the menu itself. */
  getAnchor?: () => Element | null;
  /** `returnFocus` is false when the user moved on to something else. */
  onClose: (returnFocus: boolean) => void;
}

/** The popup menu of the right-click and of the toolbar's three dots. */
export function Menu({
  at,
  label,
  className,
  quick = [],
  groups,
  getAnchor,
  onClose,
}: MenuProps): ReactNode {
  const menuRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ getAnchor, onClose });
  latest.current = { getAnchor, onClose };

  const items = (within: Element | null = menuRef.current): HTMLElement[] =>
    Array.from(within?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    // Same as the column menu: the top layer keeps it clear of the scroll container.
    if (menu !== null && typeof menu.showPopover === "function") {
      menu.popover = "manual";
      menu.showPopover();
    }
  }, []);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (menu === null) return;
    const { clientWidth, clientHeight } = menu.ownerDocument.documentElement;
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(GAP, Math.min(at.x, clientWidth - width - GAP))}px`;
    menu.style.top = `${Math.max(GAP, Math.min(at.y, clientHeight - height - GAP))}px`;
    const all = items();
    const first = all.find((item) => item.getAttribute("aria-disabled") !== "true") ?? all[0];
    first?.focus({ preventScroll: true });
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
        const target = event.target as Node;
        if (menuRef.current?.contains(target) || latest.current.getAnchor?.()?.contains(target)) {
          return;
        }
        latest.current.onClose(false);
      },
      { signal, capture: true },
    );
    view.addEventListener("resize", () => latest.current.onClose(true), { signal });
    return () => listeners.abort();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Grid shortcuts must not act on keys pressed in the menu.
    event.stopPropagation();
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      onClose(true);
      return;
    }
    const target = event.target as HTMLElement;
    const row = target.closest("[data-menu-quick]");
    const sideways = event.key === "ArrowLeft" || event.key === "ArrowRight";
    if (sideways && row === null) return;
    const all = items(sideways ? row : menuRef.current);
    const current = all.indexOf(target);
    const next = {
      ArrowDown: current + 1,
      ArrowRight: current + 1,
      ArrowUp: current - 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    all[(next + all.length) % all.length]?.focus({ preventScroll: true });
  };

  const item = (entry: MenuEntry) => (
    <button
      key={entry.id}
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={entry.danger === true ? "gridly-menu-item gridly-menu-danger" : "gridly-menu-item"}
      // Not `disabled`: the arrows still reach it, so it can be read out.
      aria-disabled={entry.disabled === true || undefined}
      onClick={entry.disabled === true ? undefined : entry.onSelect}
    >
      <span className="gridly-menu-icon" aria-hidden="true">
        {entry.icon}
      </span>
      <span className="gridly-menu-label">{entry.label}</span>
      {entry.hint !== undefined ? (
        <kbd className="gridly-menu-hint" aria-hidden="true">
          {entry.hint}
        </kbd>
      ) : null}
    </button>
  );

  const shown = groups.filter((group) => group.length > 0);
  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      className={["gridly-menu", className].filter(Boolean).join(" ")}
      style={{ position: "fixed", right: "auto", bottom: "auto", margin: 0, zIndex: 10 }}
      onKeyDown={handleKeyDown}
      // The menu key fires this again once the menu has the focus.
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || event.currentTarget.contains(next)) return;
        if (!latest.current.getAnchor?.()?.contains(next)) onClose(false);
      }}
    >
      {quick.length > 0 ? (
        <div role="group" className="gridly-menu-quick" data-menu-quick="">
          {quick.map(item)}
        </div>
      ) : null}
      {shown.map((group, index) => (
        <div key={group[0]?.id} role="group" className="gridly-menu-group">
          {index > 0 || quick.length > 0 ? (
            <div role="separator" className="gridly-menu-separator" />
          ) : null}
          {group.map(item)}
        </div>
      ))}
    </div>
  );
}
