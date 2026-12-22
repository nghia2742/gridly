"use client";

import { useState, type KeyboardEvent } from "react";
import { Grid } from "@niano/gridly";
import { getMemberId, memberColumns, members, startAt } from "@/components/docs/demo-members";
import { shortcutOf } from "@/components/docs/gestures";
import { ShortcutKeys } from "@/components/docs/shortcut-list";
import { shortcuts, type Shortcut } from "@/components/docs/shortcuts";

const all: Shortcut[] = Object.values(shortcuts).flat();
const start = startAt("m1", "name");
const rows = members.slice(0, 4);
// Narrow enough to show all three beside the text.
const columns = memberColumns.map((column) => ({ ...column, width: 128 }));

/** The id of the shortcut a key press in the grid stands for, or null. */
function pressed(event: KeyboardEvent): string | null {
  const { key } = event;
  const target = event.target as Element;
  if (event.nativeEvent.isComposing) return null;
  if (target.closest("[data-gridly-editor]") !== null) {
    return { Enter: "save", Tab: "leave", Escape: "cancel" }[key] ?? null;
  }
  if (target.closest(".gridly-column-menu") !== null) {
    if (key === "Escape") return "close";
    return key === "Enter" && target.matches("input") ? "apply" : null;
  }
  if (target.closest("thead") !== null) {
    if (key !== "Enter" && key !== " ") return key === "Tab" ? "header" : null;
    return target.matches("[aria-haspopup]") ? "menu" : "sort";
  }
  if (event.ctrlKey || event.metaKey) {
    return key.toLowerCase() === "v" ? "paste" : shortcutOf(event);
  }
  if (event.altKey) return null;
  if (key.startsWith("Arrow")) return event.shiftKey ? "extend" : "move";
  const named = { Enter: "down", Tab: "enter", Escape: "clear", F2: "open" }[key];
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
