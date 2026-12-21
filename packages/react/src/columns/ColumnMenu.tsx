import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { isFocusTarget } from "../focus/domFocus.js";
import { Icon, type IconName } from "./icons.js";
import type { PinSide } from "./layout.js";

/** Space between the menu and its button or the edge of the window, in pixels. */
const GAP = 4;

export interface ColumnMenuProps {
  /** Column name used in accessible labels. */
  name: string;
  /** The button the menu belongs to; null while its column is gone. */
  getAnchor: () => HTMLElement | null;
  /** `returnFocus` is false when the user moved on to something else. */
  onClose: (returnFocus: boolean) => void;
  /** Absent when the column cannot be sorted. */
  sort?: { value: "asc" | "desc" | null; onChange: (value: "asc" | "desc" | null) => void };
  /** Absent when the column cannot be filtered. */
  filter?: { value: string; onChange: (value: string) => void };
  /** Absent when the column cannot be pinned. */
  pin?: { value: PinSide | null; onChange: (value: PinSide | null) => void };
  /** Absent when the column cannot be moved. `index` counts from 0 among `count` columns. */
  move?: { index: number; count: number; onMove: (step: -1 | 1) => void };
  /** Absent when the column cannot be hidden. */
  hide?: { disabled: boolean; onHide: () => void };
  /** Every column with its visibility. Always present: it is how hidden columns come back. */
  columns?: {
    items: { id: string; name: string; visible: boolean; disabled: boolean }[];
    onToggle: (id: string, visible: boolean) => void;
  };
  /** Absent when the column cannot be resized. */
  width?: { value: number; onChange: (value: number) => void; onReset: () => void };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="gridly-column-menu-section">
      <span className="gridly-column-menu-title" aria-hidden="true">
        {title}
      </span>
      {children}
    </div>
  );
}

function Item({
  icon,
  pressed,
  disabled = false,
  onClick,
  children,
}: {
  icon: IconName;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="gridly-column-menu-item"
      aria-pressed={pressed}
      // Not `disabled`: that would drop the focus when the last step is taken.
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}

/** Takes a typed width on Enter or when leaving the input, not on every digit. */
function WidthInput({
  name,
  value,
  onChange,
}: {
  name: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const apply = () => {
    const next = Number(draft);
    if (draft !== null && draft.trim() !== "" && Number.isFinite(next)) onChange(next);
    setDraft(null);
  };
  return (
    <input
      type="number"
      className="gridly-filter-input"
      aria-label={`Width of ${name} in pixels`}
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={apply}
      onKeyDown={(event) => {
        if (event.key === "Enter") apply();
      }}
    />
  );
}

/** Non-modal panel with the sort, filter, pin, order and width settings of one column. */
export function ColumnMenu({
  name,
  getAnchor,
  onClose,
  sort,
  filter,
  pin,
  move,
  hide,
  columns,
  width,
}: ColumnMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ getAnchor, onClose });
  latest.current = { getAnchor, onClose };

  const place = () => {
    const panel = panelRef.current;
    const anchor = latest.current.getAnchor()?.getBoundingClientRect();
    if (panel === null || anchor === undefined) return;
    const { clientWidth, clientHeight } = panel.ownerDocument.documentElement;
    const { width: panelWidth, height } = panel.getBoundingClientRect();
    const left = Math.min(anchor.right - panelWidth, clientWidth - panelWidth - GAP);
    const below = anchor.bottom + GAP;
    const fits = below + height + GAP <= clientHeight;
    panel.style.left = `${Math.max(GAP, left)}px`;
    panel.style.top = `${fits ? below : Math.max(GAP, clientHeight - height - GAP)}px`;
  };

  useLayoutEffect(() => {
    const panel = panelRef.current;
    // The top layer keeps the panel clear of the scroll container and of
    // transformed ancestors. Without popover support it is just `fixed`, and the
    // attribute must stay away because it hides an element that is not shown.
    if (panel !== null && typeof panel.showPopover === "function") {
      panel.popover = "manual";
      panel.showPopover();
    }
    const controls = Array.from(panel?.querySelectorAll<HTMLElement>("*") ?? []);
    controls.find(isFocusTarget)?.focus({ preventScroll: true });
  }, []);

  // The button can move under the menu, for example when a width is typed.
  useLayoutEffect(place);

  useEffect(() => {
    const doc = panelRef.current?.ownerDocument;
    const view = doc?.defaultView;
    if (!doc || !view) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    const pointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      // The button closes its own menu when it is clicked.
      if (latest.current.getAnchor()?.contains(target)) return;
      // Closing removes the inputs before they blur, which would drop a typed width.
      const focused = doc.activeElement;
      if (focused instanceof HTMLElement && panelRef.current?.contains(focused)) focused.blur();
      latest.current.onClose(false);
    };
    doc.addEventListener("pointerdown", pointerDown, { signal, capture: true });
    doc.addEventListener("scroll", place, { signal, capture: true, passive: true });
    view.addEventListener("resize", place, { signal });
    return () => listeners.abort();
  }, []);

  const choose = (change: () => void) => () => {
    change();
    onClose(true);
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={`${name} column options`}
      className="gridly-column-menu"
      style={{ position: "fixed", right: "auto", bottom: "auto", margin: 0, zIndex: 10 }}
      onKeyDown={(event) => {
        // Grid shortcuts must not act on keys pressed in the menu.
        event.stopPropagation();
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        onClose(true);
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || event.currentTarget.contains(next)) return;
        if (getAnchor()?.contains(next)) return;
        onClose(false);
      }}
    >
      {sort ? (
        <Section title="Sort">
          <Item
            icon="sortAsc"
            pressed={sort.value === "asc"}
            onClick={choose(() => sort.onChange("asc"))}
          >
            Sort ascending
          </Item>
          <Item
            icon="sortDesc"
            pressed={sort.value === "desc"}
            onClick={choose(() => sort.onChange("desc"))}
          >
            Sort descending
          </Item>
          {sort.value !== null ? (
            <Item icon="clear" onClick={choose(() => sort.onChange(null))}>
              Clear sort
            </Item>
          ) : null}
        </Section>
      ) : null}
      {filter ? (
        <Section title="Filter">
          <input
            className="gridly-filter-input"
            placeholder="Contains…"
            aria-label={`Filter ${name}`}
            value={filter.value}
            onChange={(event) => filter.onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) onClose(true);
            }}
          />
          {filter.value !== "" ? (
            <Item icon="clear" onClick={choose(() => filter.onChange(""))}>
              Clear filter
            </Item>
          ) : null}
        </Section>
      ) : null}
      {pin ? (
        <Section title="Pin">
          <Item
            icon="pinLeft"
            pressed={pin.value === "left"}
            onClick={choose(() => pin.onChange("left"))}
          >
            Pin left
          </Item>
          <Item
            icon="pinRight"
            pressed={pin.value === "right"}
            onClick={choose(() => pin.onChange("right"))}
          >
            Pin right
          </Item>
          {pin.value !== null ? (
            <Item icon="unpin" onClick={choose(() => pin.onChange(null))}>
              Unpin
            </Item>
          ) : null}
        </Section>
      ) : null}
      {move ? (
        // Stays open, so a column can be moved several places.
        <Section title="Order">
          <Item icon="moveLeft" disabled={move.index === 0} onClick={() => move.onMove(-1)}>
            Move left
          </Item>
          <Item
            icon="moveRight"
            disabled={move.index === move.count - 1}
            onClick={() => move.onMove(1)}
          >
            Move right
          </Item>
          <span role="status" className="gridly-column-menu-title">
            {`Position ${move.index + 1} of ${move.count}`}
          </span>
        </Section>
      ) : null}
      {hide || columns ? (
        // Stays open, so several columns can be shown or hidden.
        <Section title="Columns">
          {hide ? (
            <Item icon="hide" disabled={hide.disabled} onClick={hide.onHide}>
              Hide column
            </Item>
          ) : null}
          {columns ? (
            <div className="gridly-column-menu-columns">
              {columns.items.map((item) => (
                <label key={item.id} className="gridly-column-menu-check">
                  <input
                    type="checkbox"
                    checked={item.visible}
                    // Not `disabled`: that would drop the focus when the last column is left.
                    aria-disabled={item.disabled || undefined}
                    onChange={(event) => {
                      if (!item.disabled) columns.onToggle(item.id, event.target.checked);
                    }}
                  />
                  {item.name}
                </label>
              ))}
            </div>
          ) : null}
        </Section>
      ) : null}
      {width ? (
        <Section title="Width">
          <WidthInput name={name} value={width.value} onChange={width.onChange} />
          <Item icon="reset" onClick={choose(width.onReset)}>
            Reset width
          </Item>
        </Section>
      ) : null}
    </div>
  );
}
