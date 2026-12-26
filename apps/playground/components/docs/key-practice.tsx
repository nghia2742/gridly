"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { shortcutOf } from "@/components/docs/gestures";
import { ShortcutKeys } from "@/components/docs/shortcut-list";
import { shortcuts, type Shortcut } from "@/components/docs/shortcuts";

export type ShortcutGroup = keyof typeof shortcuts;

const Tried = createContext<{ tried: ReadonlySet<string>; add: (id: string) => void }>({
  tried: new Set(),
  add: () => {},
});

/** Remembers which shortcuts the reader has pressed, for every demo and list of the page. */
export function KeyPractice({ children }: { children: ReactNode }) {
  const [tried, setTried] = useState<ReadonlySet<string>>(new Set());
  const add = (id: string) => setTried((old) => (old.has(id) ? old : new Set(old).add(id)));
  return <Tried value={{ tried, add }}>{children}</Tried>;
}

export const useTried = () => useContext(Tried).tried;

/** The id of the shortcut a key press in a grid stands for, or null. */
function pressed(event: KeyboardEvent): string | null {
  const { key } = event;
  const target = event.target as Element;
  if (event.nativeEvent.isComposing) return null;
  if (target.closest("[data-gridly-editor]") !== null) {
    // The list of choices, whose search field keeps the focus.
    if (target.getAttribute("role") === "combobox") {
      const inList = {
        ArrowUp: "option",
        ArrowDown: "option",
        PageUp: "optionPage",
        PageDown: "optionPage",
        " ": "optionTick",
        Enter: "optionDone",
      }[key];
      if (inList !== undefined) return inList;
    }
    if (key === "Enter" && target.matches("textarea") && (event.shiftKey || event.altKey)) {
      return "newline";
    }
    return { Enter: "save", Tab: "leave", Escape: "cancel" }[key] ?? null;
  }
  if (target.closest(".gridly-find-bar") !== null) {
    if (key === "Escape") return "closeFind";
    // Enter in the Replace field replaces; only the Find field steps through matches.
    if (key !== "Enter" || !target.matches('input[aria-label="Find"]')) return null;
    return event.shiftKey ? "previous" : "next";
  }
  if (target.closest(".gridly-row-menu") !== null) return null;
  if (target.closest(".gridly-column-menu") !== null) {
    if (key === "Escape") return "close";
    return key === "Enter" && target.matches("input") ? "apply" : null;
  }
  if (target.closest("thead") !== null) {
    if (key !== "Enter" && key !== " ") return null;
    if (target.matches("[aria-haspopup]")) return "menu";
    if (!target.matches(".gridly-header-sort")) return null;
    return event.shiftKey ? "sortMore" : "sort";
  }
  const has = (selector: string) => target.querySelector(selector) !== null;
  if (event.ctrlKey || event.metaKey) {
    if (key.startsWith("Arrow")) return "jump";
    if (key === "Home" || key === "End") return "corners";
    if (key === "Enter") return has(".gridly-link") ? "link" : null;
    const letter = { v: "paste", a: "all", f: "find" }[key.toLowerCase()];
    return letter ?? shortcutOf(event);
  }
  if (event.altKey) return null;
  if (key === "ContextMenu" || (key === "F10" && event.shiftKey)) return "rowMenu";
  if (key === " " && event.shiftKey) {
    return target.closest("table")?.querySelector(".gridly-select-cell") ? "row" : null;
  }
  // A checkbox cell takes Space and no other character.
  if (has(".gridly-checkbox") && key.length === 1) return key === " " ? "tick" : null;
  if (key.startsWith("Arrow")) return event.shiftKey ? "extend" : "move";
  // With Shift, the grid ignores these.
  if (event.shiftKey && ["Escape", "F2", "Delete", "Backspace"].includes(key)) return null;
  const named = {
    Enter: "down",
    Escape: "clear",
    F2: "open",
    Home: "ends",
    End: "ends",
    PageUp: "page",
    PageDown: "page",
    Delete: "empty",
    Backspace: "empty",
  }[key];
  // Tab is read when it is released: only then is it known where the focus went.
  return named ?? (key.length === 1 ? "type" : null);
}

/** Wraps one demo grid: names each shortcut of its `groups` as the reader presses it. */
export function KeyArea({ groups, children }: { groups: ShortcutGroup[]; children: ReactNode }) {
  const { add } = useContext(Tried);
  const [last, setLast] = useState<Shortcut | null>(null);
  const dragging = useRef(false);
  // A Tab that left an editor moves the focus too; it must not count twice.
  const leaving = useRef(false);
  // A Tab from one cell to another is not one that goes into the cells.
  const fromCell = useRef(false);

  const report = (id: string | null) => {
    // A drag can be cancelled on any of the tables.
    const found = [...groups, "drag" as const]
      .flatMap((group) => shortcuts[group]).find((item) => item.id === id);
    if (found === undefined) return;
    setLast(found);
    add(found.id);
  };

  // A drag keeps the focus where it was, so its Escape is heard on the window.
  const escape = useRef(report);
  escape.current = report;
  useEffect(() => {
    const down = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && dragging.current) escape.current("drag");
    };
    const up = () => (dragging.current = false);
    window.addEventListener("keydown", down, true);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <div
      data-ui
      className="min-w-0"
      onKeyDownCapture={(event) => {
        leaving.current = event.key === "Tab" && pressed(event) === "leave";
        if (event.key === "Tab") {
          fromCell.current = (event.target as Element).closest("tbody") !== null;
        }
        if (!dragging.current) report(pressed(event));
      }}
      onKeyUpCapture={(event) => {
        if (event.key !== "Tab" || leaving.current) return;
        const target = event.target as Element;
        if (target.closest("thead") !== null) report("header");
        else if (target.closest("tbody") !== null) report(fromCell.current ? "across" : "enter");
        fromCell.current = false;
      }}
      onPointerDownCapture={(event) => {
        const target = event.target as Element;
        dragging.current =
          target.closest("th, .gridly-fill-handle, .gridly-resize-handle") !== null;
      }}
    >
      {children}
      <p role="status" className="mt-3 flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {last === null ? (
          <span className="text-muted-foreground">Keys you press show up here.</span>
        ) : (
          <>
            <span className="[&>span]:items-start">
              <ShortcutKeys keys={last.keys} />
            </span>
            <span className="font-medium">{last.action}</span>
          </>
        )}
      </p>
    </div>
  );
}
