import { useState, type KeyboardEvent, type MouseEvent } from "react";
import type { RowView } from "../rowModel/view.js";

/** The keys that open a context menu. */
export function isMenuKey(event: KeyboardEvent): boolean {
  return event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
}

/** Whether a mouse press is one the browser answers with a context menu. */
export function isMenuPress(event: MouseEvent): boolean {
  if (event.button === 2) return true;
  // On a Mac, Ctrl+click is a right-click; elsewhere it adds to the selection.
  const platform = event.currentTarget.ownerDocument.defaultView?.navigator.platform ?? "";
  return event.button === 0 && event.ctrlKey && platform.startsWith("Mac");
}

/**
 * Links and text fields keep the browser's menu: opening in a tab, spelling, pasting. The
 * address of a `link` or `email` cell does not: the grid's menu opens it.
 */
export function hasOwnMenu(target: EventTarget): boolean {
  if (!(target instanceof Element)) return false;
  const own = target.closest(
    'a[href], input, textarea, [contenteditable]:not([contenteditable="false"])',
  );
  return own !== null && own.closest("[data-gridly-address]") === null;
}

/** The row that takes the place of a deleted one: the next that stays, or else the previous. */
export function neighbourRow(
  rows: Pick<RowView, "count" | "idAt" | "positionOf">,
  rowId: string,
  removed: ReadonlySet<string>,
): string | null {
  const index = rows.positionOf(rowId);
  for (let position = index + 1; position < rows.count; position += 1) {
    const id = rows.idAt(position)!;
    if (!removed.has(id)) return id;
  }
  for (let position = index - 1; position >= 0; position -= 1) {
    const id = rows.idAt(position)!;
    if (!removed.has(id)) return id;
  }
  return null;
}

/**
 * React keys of rows. A row whose ID changes keeps its key, so its elements
 * stay, with the focus and any text typed in an open editor.
 */
export function useRowKeys() {
  const [keys] = useState(() => {
    const byId = new Map<string, string>();
    let reused = 0;
    const keyOf = (rowId: string) => byId.get(rowId) ?? rowId;
    return {
      keyOf,
      rename: (ids: ReadonlyMap<string, string>) => {
        for (const [from, to] of ids) {
          byId.set(to, keyOf(from));
          // The old ID may be given to another row later. No row ID starts with a space.
          byId.set(from, ` ${++reused}`);
        }
      },
    };
  });
  return keys;
}
