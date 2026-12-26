import type { KeyboardEvent } from "react";
import type { HistoryDirection } from "@niano/gridly-core";

/** Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y redo. */
export function historyShortcut(event: KeyboardEvent): HistoryDirection | undefined {
  // AltGr reports Ctrl+Alt while typing characters on some keyboard layouts.
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return undefined;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  return key === "y" && !event.shiftKey ? "redo" : undefined;
}
