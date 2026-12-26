import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { GridCellError, GridCellSelectionState } from "@niano/gridly";
import { isRange, rowsDiffer, shortcutOf } from "@/components/docs/gestures";
import { usePlayTick } from "./play-steps";

/** What the reader did last: it tells what a change of the data or the selection was. */
type Gesture = "edit" | "paste" | "fill" | "undo" | "other";

const inEditor = (target: EventTarget) =>
  (target as Element).closest("[data-gridly-editor], input, select, textarea") !== null;

/**
 * Ticks the steps of "How to play" from the reader's own actions. `gridEvents` go on an
 * element around the grid; the rest is told what the grid and the form report.
 */
export function usePlayGestures() {
  const tick = usePlayTick();
  const gesture = useRef<Gesture>("other");

  const copied = (target: EventTarget) => {
    if (!inEditor(target)) tick("copy");
  };

  return {
    tick,
    gesture,
    gridEvents: {
      onKeyDownCapture: (event: KeyboardEvent) => {
        const shortcut = shortcutOf(event);
        if (shortcut === "copy" || shortcut === "cut") {
          if ((event.target as Element).closest(".gridly-grid") !== null) copied(event.target);
        }
        gesture.current = shortcut === null ? "edit" : shortcut === "undo" ? "undo" : "other";
      },
      onPointerDownCapture: (event: PointerEvent) => {
        const onHandle = (event.target as Element).closest(".gridly-fill-handle") !== null;
        gesture.current = onHandle ? "fill" : "edit";
      },
      onPasteCapture: (event: ClipboardEvent) => {
        gesture.current = inEditor(event.target) ? "edit" : "paste";
      },
      onCopyCapture: (event: ClipboardEvent) => copied(event.target),
      onCutCapture: (event: ClipboardEvent) => copied(event.target),
      onClickCapture: (event: MouseEvent) => {
        const target = event.target as Element;
        if (target.closest("[data-column-menu]") !== null) tick("menu");
        // Runs before the button does: a toolbar button is no edit of a cell.
        const tool = target.closest("[data-gridly-tool]")?.getAttribute("data-gridly-tool");
        if (tool) gesture.current = tool === "undo" ? "undo" : "other";
      },
    },
    dataChanged<Row extends object>(before: readonly Row[], after: readonly Row[]) {
      // The row menu adds and deletes rows, which is no edit of a cell.
      if (before.length !== after.length && gesture.current === "edit") return;
      const changed = after.some(
        (row, index) => row !== before[index] && rowsDiffer([before[index] as Row], [row]),
      );
      const source = gesture.current;
      if (changed && source !== "other") tick(source);
    },
    selectionChanged(selection: GridCellSelectionState) {
      // A fill and a paste select cells too, but are not a selection of the reader's.
      if (gesture.current === "edit" && isRange(selection)) tick("range");
    },
  };
}

/** Ticks "Paste a bad value" when a paste adds an error to the form. */
export function useBadPaste(
  errors: GridCellError[],
  gesture: ReturnType<typeof usePlayGestures>["gesture"],
) {
  const tick = usePlayTick();
  const keys = errors.map((error) => `${error.rowId}:${error.columnId}`).join("|");
  const seen = useRef(keys);
  useEffect(() => {
    const before = new Set(seen.current.split("|"));
    seen.current = keys;
    if (gesture.current === "paste" && keys.split("|").some((key) => key && !before.has(key))) {
      tick("bad");
    }
  }, [keys, gesture, tick]);
}
