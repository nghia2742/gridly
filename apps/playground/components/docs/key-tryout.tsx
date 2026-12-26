"use client";

import { useState, type KeyboardEvent } from "react";
import { Grid } from "@niano/gridly";
import {
  getMemberId,
  memberColumns,
  members,
  startAt,
  type Member,
} from "@/components/docs/demo-members";
import { shortcutOf } from "@/components/docs/gestures";
import { ShortcutKeys } from "@/components/docs/shortcut-list";
import { shortcuts, type Shortcut } from "@/components/docs/shortcuts";

const all: Shortcut[] = Object.values(shortcuts).flat();
const start = startAt("m1", "name");
const rows = members.slice(0, 4);
let added = 0;
const createMember = (): Member => ({ id: `new${++added}`, name: "", team: "", score: 0 });
// Narrow enough to show all three beside the text.
const columns = memberColumns.map((column) => ({ ...column, width: 128 }));

/** The id of the shortcut a key press in the grid stands for, or null. */
function pressed(event: KeyboardEvent): string | null {
  const { key } = event;
  const target = event.target as Element;
  if (event.nativeEvent.isComposing) return null;
  if (target.closest("[data-gridly-editor]") !== null) {
    if (key === "Enter" && target.matches("textarea") && (event.shiftKey || event.altKey)) {
      return "newline";
    }
    return { Enter: "save", Tab: "leave", Escape: "cancel" }[key] ?? null;
  }
  if (target.closest(".gridly-find-bar") !== null) {
    if (key === "Escape") return "closeFind";
    if (key !== "Enter" || !target.matches("input")) return null;
    return event.shiftKey ? "previous" : "next";
  }
  if (target.closest(".gridly-row-menu") !== null) return null;
  if (target.closest(".gridly-column-menu") !== null) {
    if (key === "Escape") return "close";
    return key === "Enter" && target.matches("input") ? "apply" : null;
  }
  if (target.closest("thead") !== null) {
    if (key !== "Enter" && key !== " ") return key === "Tab" ? "header" : null;
    if (target.matches("[aria-haspopup]")) return "menu";
    return event.shiftKey ? "sortMore" : "sort";
  }
  if (event.ctrlKey || event.metaKey) {
    if (key.startsWith("Arrow")) return "jump";
    const named = { Home: "corners", End: "corners", Enter: "link" }[key];
    const letter = { v: "paste", a: "all", f: "find" }[key.toLowerCase()];
    return named ?? letter ?? shortcutOf(event);
  }
  if (event.altKey) return null;
  if (key === "ContextMenu" || (key === "F10" && event.shiftKey)) return "rowMenu";
  if (key === " " && event.shiftKey) return "row";
  if (key.startsWith("Arrow")) return event.shiftKey ? "extend" : "move";
  const named = {
    Enter: "down",
    Tab: "enter",
    Escape: "clear",
    F2: "open",
    Home: "ends",
    End: "ends",
    PageUp: "page",
    PageDown: "page",
    Delete: "empty",
    Backspace: "empty",
  }[key];
  return named ?? (key.length === 1 ? "type" : null);
}

/** A small grid that names each shortcut as the reader presses it. */
export function KeyTryout() {
  const [last, setLast] = useState<Shortcut | null>(null);
  return (
    <div
      // Without a keyboard there is nothing to press.
      className="mt-8 grid overflow-hidden rounded-lg bg-foreground/5 pointer-coarse:hidden lg:grid-cols-[minmax(0,1fr)_15rem]"
    >
      <div
        data-ui
        className="min-w-0 p-2"
        onKeyDownCapture={(event) => {
          const id = pressed(event);
          if (id !== null) setLast(all.find((shortcut) => shortcut.id === id) ?? null);
        }}
      >
        <Grid
          data={rows}
          columns={columns}
          getRowId={getMemberId}
          onSubmit={() => {}}
          createRow={createMember}
          actions={false}
          aria-label="Members to try keys on"
          className="demo-grid"
          height={172}
          defaultActiveCell={start.cell}
          defaultCellSelection={start.selection}
        />
      </div>
      <div
        role="status"
        className="flex min-h-24 flex-col items-start justify-center gap-1 px-5 py-4"
      >
        {last === null ? (
          <>
            <span className="font-medium">Try a key</span>
            <span className="text-sm text-muted-foreground">
              Click a cell, then press any shortcut on this page.
            </span>
          </>
        ) : (
          <>
            <span className="mb-1.5 [&>span]:items-start">
              <ShortcutKeys keys={last.keys} />
            </span>
            <span className="font-medium">{last.action}</span>
            <span className="text-sm text-muted-foreground">{last.hint}</span>
          </>
        )}
      </div>
    </div>
  );
}
