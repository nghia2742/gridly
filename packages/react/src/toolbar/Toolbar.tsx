import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { HistoryDirection } from "@niano/gridly-core";
import { Icon } from "../columns/icons.js";
import type { FormBar } from "../form/binding.js";
import { useLabels } from "../labels.js";
import { LAST_LEVEL, menuGroups, trimSeparators, type Entry, type Tool } from "./items.js";
import { Menu } from "./Menu.js";
import { historyShortcut } from "../state/historyShortcut.js";
import { useFormStatus } from "./useFormStatus.js";

/** Read out by a screen reader, but not shown. */
const HIDDEN: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

/**
 * Inline, so that the bar also works without the stylesheet. `contain` keeps its buttons from
 * widening what is around it: the bar fits itself to the width it gets.
 */
const BAR: CSSProperties = {
  display: "flex",
  flex: "none",
  alignItems: "center",
  overflow: "hidden",
  whiteSpace: "nowrap",
  contain: "inline-size",
};

export interface ToolbarTicked {
  rowIds: readonly string[];
  /** How many of them the buttons act on: those the filters leave. */
  actionCount: number;
  copy: () => void;
  clear: () => void;
  duplicate: (() => void) | undefined;
  remove: (() => void) | undefined;
  /** `renderSelectionActions` of the consumer, in place of Duplicate and Delete. */
  custom: ReactNode;
  /** The last ticked row went away together with the button that had focus. */
  onFocusLost: () => void;
}

export interface ToolbarProps {
  entries: readonly Entry[];
  discard: boolean;
  save: boolean;
  /** Absent in a grid without a form. */
  form: FormBar | undefined;
  /** Absent in a grid without row selection. */
  ticked: ToolbarTicked | undefined;
  /** Ctrl/Cmd+Z and redo on a button of the bar, where Discard leaves the focus. */
  onHistoryKey?: ((direction: HistoryDirection) => void) | undefined;
}

/**
 * The bar above the grid. It drops labels, and then moves buttons into a menu, until it fits:
 * level 0 shows every label, `LAST_LEVEL` the least.
 */
export function Toolbar({
  entries,
  discard,
  save,
  form,
  ticked,
  onHistoryKey,
}: ToolbarProps): ReactNode {
  const labels = useLabels();
  const text = labels.toolbar;
  const status = useFormStatus(form);
  const barRef = useRef<HTMLDivElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const [level, setLevel] = useState(0);
  const [measured, measureAgain] = useReducer((version: number) => version + 1, 0);
  const [current, setCurrent] = useState<string | null>(null);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const count = ticked?.rowIds.length ?? 0;
  const selecting = count > 0;

  const moved = selecting ? [] : menuGroups(entries, level);
  const shown = selecting
    ? []
    : trimSeparators(entries.filter((entry) => entry === "|" || level < entry.menuFrom));
  const discards = discard && !selecting && status.hasDraft;
  const inMenu = discards && level >= LAST_LEVEL;
  const hasMore = !selecting && (moved.length > 0 || inMenu);
  const badge = level >= 2 && status.changes > 0 ? status.changes : 0;

  /** Everything but the level that changes how wide the buttons are. */
  const signature = JSON.stringify([
    entries.map((entry) => (entry === "|" ? entry : [entry.id, entry.label])),
    selecting
      ? [count, ticked?.actionCount, ticked?.duplicate !== undefined, ticked?.remove !== undefined]
      : null,
    [save && status.isSaving, save && status.changes, discard && status.hasDraft],
    form !== undefined && status.summary,
  ]);
  const fitted = useRef("");
  // Measuring lays the page out, so it runs only when the buttons or the size of the bar can
  // have changed, and not on every render of the grid. The observer below reports sizes.
  useLayoutEffect(() => {
    const bar = barRef.current;
    // Hidden, so there is nothing to measure.
    if (bar === null || bar.clientWidth === 0) return;
    const custom = Array.from(
      bar.querySelectorAll<HTMLElement>("[data-gridly-custom]"),
      (element) => element.offsetWidth,
    );
    const key = `${bar.clientWidth}|${custom.join()}|${signature}`;
    if (fitted.current !== key) {
      fitted.current = key;
      // Start again with every label: there can be room for them now.
      if (level !== 0) {
        setLevel(0);
        return;
      }
    }
    if (level < LAST_LEVEL && bar.scrollWidth > bar.clientWidth) setLevel(level + 1);
  }, [signature, level, measured, labels]);
  useEffect(() => {
    const bar = barRef.current;
    if (bar === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measureAgain());
    observer.observe(bar);
    for (const custom of bar.querySelectorAll("[data-gridly-custom]")) observer.observe(custom);
    return () => observer.disconnect();
  }, [signature]);

  useEffect(() => {
    if (!hasMore) setMenuAt(null);
  }, [hasMore]);

  const hadFocus = useRef(false);
  const onFocusLost = ticked?.onFocusLost;
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (selecting || !hadFocus.current || bar === null) return;
    const focused = bar.ownerDocument.activeElement;
    if (focused === null || focused === bar.ownerDocument.body) onFocusLost?.();
  }, [selecting]);

  /** The buttons of the bar in order; one of them is what Tab reaches. */
  const ids: string[] = selecting
    ? [
        "clear",
        ...(ticked?.duplicate ? ["duplicate"] : []),
        "copy",
        ...(ticked?.remove ? ["delete"] : []),
      ]
    : [
        ...shown.flatMap((entry) => (entry === "|" || entry.render ? [] : [entry.id])),
        ...(hasMore ? ["more"] : []),
        ...(discards && !inMenu ? ["discard"] : []),
        ...(save ? ["save"] : []),
      ];
  const tabStop = current !== null && ids.includes(current) ? current : ids[0];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    // Controls of the consumer keep their keys.
    if (!target.hasAttribute("data-gridly-tool")) return;
    const step = historyShortcut(event);
    if (step !== undefined && onHistoryKey !== undefined) {
      event.preventDefault();
      onHistoryKey(step);
      return;
    }
    const all = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-gridly-tool]"));
    const at = all.indexOf(target);
    const next = {
      ArrowRight: at + 1,
      ArrowLeft: at - 1,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    all[(next + all.length) % all.length]?.focus();
  };

  const tool = (
    id: string,
    label: string,
    icon: ReactNode,
    run: () => void,
    {
      iconOnly = false,
      disabled = false,
      className = "",
      expanded,
      buttonRef,
      badge: number,
    }: {
      iconOnly?: boolean;
      disabled?: boolean | undefined;
      className?: string;
      expanded?: boolean;
      buttonRef?: typeof saveRef;
      badge?: number | undefined;
    } = {},
  ) => (
    <button
      key={id}
      ref={buttonRef}
      type="button"
      data-gridly-tool={id}
      className={["gridly-toolbar-button", className].filter(Boolean).join(" ")}
      tabIndex={tabStop === id ? 0 : -1}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      aria-haspopup={id === "more" ? "menu" : undefined}
      aria-expanded={expanded}
      // Not `disabled`: the button would lose the focus on the last press.
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : run}
      onFocus={() => setCurrent(id)}
    >
      {icon !== undefined && icon !== null ? (
        <span className="gridly-toolbar-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {iconOnly ? null : label}
      {number !== undefined ? (
        // The label says the same in words.
        <span className="gridly-toolbar-badge" aria-hidden="true">
          {number.toLocaleString("en-US")}
        </span>
      ) : null}
    </button>
  );

  const separator = (key: string | number) => (
    <span
      key={key}
      role="separator"
      aria-orientation="vertical"
      className="gridly-toolbar-separator"
    />
  );

  /** A button for the ticked rows. It names their number when a filter hides some of them. */
  const rowTool = (
    id: "duplicate" | "copy" | "delete",
    icon: ReactNode,
    run: () => void,
    className = "",
  ) => {
    const acted = ticked?.actionCount ?? 0;
    const partial = acted < count;
    const iconOnly = level >= 2;
    return tool(id, partial ? text.someOf(text[id], acted, count) : text[id], icon, run, {
      iconOnly,
      className,
      disabled: acted === 0,
      badge: iconOnly && partial ? acted : undefined,
    });
  };

  const getMore = () => barRef.current?.querySelector('[data-gridly-tool="more"]') ?? null;
  const closeMenu = (returnFocus: boolean) => {
    if (returnFocus) (getMore() as HTMLElement | null)?.focus();
    setMenuAt(null);
  };
  const menuItem = (entry: Tool) => ({
    id: entry.id,
    label: entry.label,
    icon: entry.icon,
    disabled: entry.disabled === true,
    onSelect: () => {
      closeMenu(true);
      entry.run();
    },
  });

  const discardAll = () => {
    // The button goes away with the changes.
    saveRef.current?.focus();
    status.discard();
  };

  return (
    <>
      <div
        ref={barRef}
        role="toolbar"
        aria-label={selecting ? labels.rowSelection.actions : text.label}
        className={selecting ? "gridly-toolbar gridly-toolbar-selecting" : "gridly-toolbar"}
        data-level={level}
        style={BAR}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          hadFocus.current = true;
        }}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (next instanceof Node && !event.currentTarget.contains(next)) {
            hadFocus.current = false;
          }
        }}
      >
        {selecting
          ? tool("clear", text.clearSelection, <Icon name="clear" />, () => ticked?.clear(), {
              iconOnly: true,
            })
          : null}
        {ticked !== undefined ? (
          <span
            role="status"
            className="gridly-selection-count"
            // At the last level it gives way, so that no button is cut off.
            style={
              !selecting
                ? HIDDEN
                : level < LAST_LEVEL
                  ? { flex: "none" }
                  : { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }
            }
          >
            {selecting ? labels.rowSelection.count(count) : ""}
          </span>
        ) : null}
        {selecting ? (
          <>
            {separator("ticked")}
            {ticked?.custom !== null && ticked?.custom !== undefined ? (
              <span
                data-gridly-custom=""
                className="gridly-toolbar-custom"
                style={{ flex: "none" }}
              >
                {ticked.custom}
              </span>
            ) : null}
            {ticked?.duplicate
              ? rowTool("duplicate", <Icon name="duplicate" />, ticked.duplicate)
              : null}
            {ticked ? rowTool("copy", <Icon name="copy" />, ticked.copy) : null}
            {ticked?.remove
              ? rowTool("delete", <Icon name="trash" />, ticked.remove, "gridly-toolbar-danger")
              : null}
          </>
        ) : (
          shown.map((entry, index) => {
            if (entry === "|") return separator(index);
            if (entry.render) {
              return (
                <span
                  key={entry.id}
                  data-gridly-custom=""
                  className="gridly-toolbar-custom"
                  style={{ flex: "none" }}
                >
                  {entry.render()}
                </span>
              );
            }
            return tool(entry.id, entry.label, entry.icon, entry.run, {
              iconOnly: level >= entry.iconFrom,
              disabled: entry.disabled,
            });
          })
        )}
        {hasMore
          ? tool(
              "more",
              text.more,
              <Icon name="more" />,
              () => {
                const rect = getMore()?.getBoundingClientRect();
                setMenuAt(
                  menuAt !== null || rect === undefined
                    ? null
                    : { x: rect.left, y: rect.bottom + 4 },
                );
              },
              { iconOnly: true, expanded: menuAt !== null },
            )
          : null}
        {form !== undefined ? (
          // Takes the room that is left. It is never cut: buttons lose their labels first.
          <span
            role="status"
            className="gridly-toolbar-status"
            style={
              selecting || level >= 2
                ? HIDDEN
                : {
                    flex: "1 1 8em",
                    minWidth: "max-content",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }
            }
            title={level < 2 ? status.summary : undefined}
          >
            {status.summary}
          </span>
        ) : null}
        {form === undefined || selecting || level >= 2 ? <span style={{ flex: "1 1 0" }} /> : null}
        {discards && !inMenu
          ? tool("discard", labels.form.discard, <Icon name="clear" />, discardAll, {
              iconOnly: level >= 2,
              disabled: status.isSaving,
            })
          : null}
        {save && !selecting ? (
          <button
            ref={saveRef}
            type="button"
            data-gridly-tool="save"
            className="gridly-toolbar-button gridly-toolbar-save"
            tabIndex={tabStop === "save" ? 0 : -1}
            aria-disabled={!status.canSave || undefined}
            onClick={status.canSave ? () => void status.save() : undefined}
            onFocus={() => setCurrent("save")}
          >
            {status.isSaving ? labels.form.saving : labels.form.save}
            {badge > 0 ? (
              // The status says the same in words.
              <span className="gridly-toolbar-badge" aria-hidden="true">
                {badge.toLocaleString("en-US")}
              </span>
            ) : null}
          </button>
        ) : null}
      </div>
      {level >= 2 && !selecting && status.notes !== "" ? (
        // The hidden status reads it out; this line is for the eyes.
        <div className="gridly-toolbar-note" aria-hidden="true">
          {status.notes}
        </div>
      ) : null}
      {menuAt !== null && hasMore ? (
        <Menu
          at={menuAt}
          label={text.more}
          getAnchor={getMore}
          onClose={closeMenu}
          groups={[
            ...moved.map((group) => group.map(menuItem)),
            inMenu
              ? [
                  {
                    id: "discard",
                    label: text.discardChanges,
                    icon: <Icon name="clear" />,
                    disabled: status.isSaving,
                    onSelect: () => {
                      closeMenu(true);
                      status.discard();
                    },
                  },
                ]
              : [],
          ]}
        />
      ) : null}
    </>
  );
}
