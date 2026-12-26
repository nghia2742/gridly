import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { isFocusTarget } from "../focus/domFocus.js";
import { useLabels } from "../labels.js";
import { Icon, type IconName } from "./icons.js";
import type { PinSide } from "./layout.js";

/** Space between the menu and its button or the edge of the window, in pixels. */
const GAP = 4;

/** How much one press of "Narrower" or "Wider" changes a width, in pixels. */
const WIDTH_STEP = 10;

/** What the two directions are called, by what the column holds. */
const SORT_LABELS = {
  text: { asc: "Sort A to Z", desc: "Sort Z to A" },
  number: { asc: "Sort low to high", desc: "Sort high to low" },
  other: { asc: "Sort ascending", desc: "Sort descending" },
};

export interface ColumnMenuProps {
  /** Column name used in accessible labels. */
  name: string;
  /** The button the menu belongs to; null while its column is gone. */
  getAnchor: () => HTMLElement | null;
  /** `returnFocus` is false when the user moved on to something else. */
  onClose: (returnFocus: boolean) => void;
  /** Place among the shown columns, counting from 1. */
  position: { place: number; count: number };
  /** Absent when the column cannot be sorted. */
  sort?: {
    value: "asc" | "desc" | null;
    /** What the column holds; it names the directions. */
    kind: "text" | "number" | "other";
    onChange: (value: "asc" | "desc" | null) => void;
  };
  /** Absent when the column cannot be filtered. */
  filter?: { value: string; onChange: (value: string) => void };
  /** Absent when the column cannot be pinned. */
  pin?: { value: PinSide | null; onChange: (value: PinSide | null) => void };
  /** Absent when the column cannot be moved. `index` counts from 0 among the `count` columns of its side. */
  move?: { index: number; count: number; onMove: (step: -1 | 1) => void };
  /** Absent when the column cannot be hidden. */
  hide?: { disabled: boolean; onHide: () => void };
  /** Every column with its visibility. Always present: it is how hidden columns come back. */
  columns?: {
    items: { id: string; name: string; visible: boolean; disabled: boolean }[];
    onToggle: (id: string, visible: boolean) => void;
    /** One change for all, so a controlled owner does not lose any of them. */
    onShowAll: () => void;
  };
  /** Absent when the column cannot be resized. */
  width?: {
    value: number;
    onChange: (value: number) => void;
    /** Absent while the column has its own width. */
    onReset?: (() => void) | undefined;
    /** Makes the column as wide as its content. */
    onFit?: () => void;
  };
}

/** One setting: its icon and name, and its controls at the right end. */
function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: IconName;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={title} className="gridly-column-menu-section">
      <Icon name={icon} />
      <span aria-hidden="true">{title}</span>
      <div className="gridly-column-menu-controls">{children}</div>
    </div>
  );
}

function Item({
  label,
  title,
  pressed,
  disabled = false,
  buttonRef,
  onClick,
  children,
}: {
  /** Accessible name, when the visible text is shorter. */
  label?: string;
  title?: string | undefined;
  pressed?: boolean;
  disabled?: boolean;
  // `Ref` and not `RefObject`: the types of React 18 and 19 disagree on the latter.
  buttonRef?: Ref<HTMLButtonElement>;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className="gridly-column-menu-item"
      aria-label={label}
      title={title}
      aria-pressed={pressed}
      // Not `disabled`: that would drop the focus when the last step is taken.
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
    >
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
    <label className="gridly-column-menu-value">
      <input
        type="number"
        aria-label={`Width of ${name} in pixels`}
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={apply}
        onKeyDown={(event) => {
          if (event.key === "Enter") apply();
        }}
      />
      <span aria-hidden="true">px</span>
    </label>
  );
}

function FilterInput({
  name,
  value,
  onChange,
  onEnter,
}: {
  name: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="gridly-column-menu-field">
      <Icon name="filter" />
      <input
        ref={inputRef}
        className="gridly-filter-input"
        placeholder="Filter: contains…"
        aria-label={`Filter ${name}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) onEnter();
        }}
      />
      {value !== "" ? (
        <Item
          label="Clear filter"
          title="Clear filter"
          onClick={() => {
            // The button goes away, and its focus would go with it.
            inputRef.current?.focus();
            onChange("");
          }}
        >
          <Icon name="clear" />
        </Item>
      ) : null}
    </div>
  );
}

/** The second view of the menu: every column with a checkbox, drawn as an eye. */
function ColumnList({
  columns: { items, onToggle, onShowAll },
  backRef,
  onBack,
}: {
  columns: NonNullable<ColumnMenuProps["columns"]>;
  backRef: RefObject<HTMLButtonElement | null>;
  onBack: () => void;
}) {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();
  const found = items.filter((item) => item.name.toLowerCase().includes(wanted));
  return (
    <>
      <div className="gridly-column-menu-header">
        <Item label="Back from all columns" buttonRef={backRef} onClick={onBack}>
          <Icon name="chevronLeft" />
          All columns
        </Item>
        <Item disabled={items.every((item) => item.visible)} onClick={onShowAll}>
          Show all
        </Item>
      </div>
      <div className="gridly-column-menu-field">
        <Icon name="search" />
        <input
          type="search"
          className="gridly-filter-input"
          placeholder="Find a column…"
          aria-label="Find a column"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div role="group" aria-label="Columns" className="gridly-column-menu-columns">
        {found.map((item) => (
          <label key={item.id} className="gridly-column-menu-check">
            <input
              type="checkbox"
              checked={item.visible}
              // Not `disabled`: that would drop the focus when the last column is left.
              aria-disabled={item.disabled || undefined}
              onChange={(event) => {
                if (!item.disabled) onToggle(item.id, event.target.checked);
              }}
            />
            {item.name}
            <Icon name={item.visible ? "eye" : "eyeOff"} />
          </label>
        ))}
      </div>
      <div role="status" className="gridly-column-menu-title">
        {found.length === 0 ? "No column matches." : ""}
      </div>
    </>
  );
}

/** Non-modal panel with the sort, filter, pin, order and width settings of one column. */
export function ColumnMenu({
  name,
  getAnchor,
  onClose,
  position,
  sort,
  filter,
  pin,
  move,
  hide,
  columns,
  width,
}: ColumnMenuProps) {
  const { fitToContent } = useLabels().view;
  const panelRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"settings" | "columns">("settings");
  const backRef = useRef<HTMLButtonElement>(null);
  const allColumnsRef = useRef<HTMLButtonElement>(null);
  /** The view the focus was last moved for. */
  const focusedView = useRef(view);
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
    const targets = controls.filter(isFocusTarget);
    // Not the filter, although it comes first: a phone would open its keyboard.
    const first = targets.find((control) => !control.matches("input")) ?? targets[0];
    first?.focus({ preventScroll: true });
  }, []);

  // The button can move under the menu, for example when a width is typed.
  useLayoutEffect(place);

  // Swapping views removes the focused button. After `place`, so nothing scrolls the page.
  useLayoutEffect(() => {
    if (focusedView.current === view) return;
    focusedView.current = view;
    (view === "columns" ? backRef : allColumnsRef).current?.focus();
  }, [view]);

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
        // One level at a time: the column list goes back to the settings first.
        if (view === "columns") setView("settings");
        else onClose(true);
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || event.currentTarget.contains(next)) return;
        if (getAnchor()?.contains(next)) return;
        onClose(false);
      }}
    >
      {view === "columns" && columns ? (
        <ColumnList columns={columns} backRef={backRef} onBack={() => setView("settings")} />
      ) : (
        <>
          <div className="gridly-column-menu-header">
            <strong>{name}</strong>
            <span className="gridly-column-menu-title">
              {`Column ${position.place} of ${position.count}`}
            </span>
          </div>
          {filter ? (
            <FilterInput
              name={name}
              value={filter.value}
              onChange={filter.onChange}
              onEnter={() => onClose(true)}
            />
          ) : null}
          {sort ? (
            <div role="group" aria-label="Sort" className="gridly-column-menu-group">
              {(["asc", "desc"] as const).map((direction) => {
                const pressed = sort.value === direction;
                return (
                  <Item
                    key={direction}
                    title={pressed ? "Clear sort" : undefined}
                    pressed={pressed}
                    onClick={choose(() => sort.onChange(pressed ? null : direction))}
                  >
                    <Icon name={direction === "asc" ? "sortAsc" : "sortDesc"} />
                    {SORT_LABELS[sort.kind][direction]}
                    {pressed ? <Icon name="check" /> : null}
                  </Item>
                );
              })}
            </div>
          ) : null}
          {pin || move || width ? (
            <div className="gridly-column-menu-group">
              {pin ? (
                <Section title="Pin" icon="pin">
                  {(["left", "right"] as const).map((side) => {
                    const pressed = pin.value === side;
                    return (
                      <Item
                        key={side}
                        label={`Pin ${side}`}
                        title={pressed ? "Unpin" : `Pin ${side}`}
                        pressed={pressed}
                        onClick={choose(() => pin.onChange(pressed ? null : side))}
                      >
                        <Icon name={side === "left" ? "pinLeft" : "pinRight"} />
                      </Item>
                    );
                  })}
                </Section>
              ) : null}
              {move ? (
                // Stays open, so a column can be moved several places.
                <Section title="Move" icon="move">
                  <Item
                    label="Move left"
                    title="Move left"
                    disabled={move.index === 0}
                    onClick={() => move.onMove(-1)}
                  >
                    <Icon name="moveLeft" />
                  </Item>
                  <span role="status" className="gridly-column-menu-value">
                    {`${position.place} of ${position.count}`}
                  </span>
                  <Item
                    label="Move right"
                    title="Move right"
                    disabled={move.index === move.count - 1}
                    onClick={() => move.onMove(1)}
                  >
                    <Icon name="moveRight" />
                  </Item>
                </Section>
              ) : null}
              {width ? (
                <Section title="Width" icon="width">
                  {width.onReset ? (
                    <Item label="Reset width" title="Reset width" onClick={choose(width.onReset)}>
                      <Icon name="reset" />
                    </Item>
                  ) : null}
                  <Item
                    label="Narrower"
                    title="Narrower"
                    onClick={() => width.onChange(width.value - WIDTH_STEP)}
                  >
                    <Icon name="minus" />
                  </Item>
                  <WidthInput name={name} value={width.value} onChange={width.onChange} />
                  <Item
                    label="Wider"
                    title="Wider"
                    onClick={() => width.onChange(width.value + WIDTH_STEP)}
                  >
                    <Icon name="plus" />
                  </Item>
                </Section>
              ) : null}
              {width?.onFit ? (
                <Item onClick={choose(width.onFit)}>
                  <Icon name="width" />
                  {fitToContent}
                </Item>
              ) : null}
            </div>
          ) : null}
          {hide || columns ? (
            <div className="gridly-column-menu-group">
              {hide ? (
                <Item disabled={hide.disabled} onClick={hide.onHide}>
                  <Icon name="eyeOff" />
                  Hide column
                </Item>
              ) : null}
              {columns ? (
                <Item buttonRef={allColumnsRef} onClick={() => setView("columns")}>
                  <Icon name="columns" />
                  All columns{" "}
                  <span className="gridly-column-menu-title">
                    {`${columns.items.filter((item) => item.visible).length} of ${columns.items.length}`}
                  </span>
                  <Icon name="chevronRight" />
                </Item>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
