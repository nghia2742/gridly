import { useLayoutEffect, useRef, type CSSProperties } from "react";

/**
 * The editor covers its cell instead of taking part in the table layout, so
 * opening one never changes the width of a column or the height of a row.
 */
export const EDITOR_STYLE: CSSProperties = { position: "absolute", inset: 0 };

/** Above pinned cells (1), below the header (3). */
const MESSAGE_Z_INDEX = 2;

/**
 * Validation message of the open editor. It floats next to the cell, so it
 * never changes the size of the row, and flips to stay inside the grid.
 */
export function EditorError({ message }: { message: string }) {
  const ref = useFloatingMessage(message);
  return (
    <span
      ref={ref}
      role="alert"
      aria-live="polite"
      className="gridly-editor-error"
      style={{
        position: "absolute",
        top: "100%",
        left: 0,
        zIndex: MESSAGE_Z_INDEX,
        width: "max-content",
      }}
    >
      {message}
    </span>
  );
}

/**
 * Error of the active cell in a form. The cell refers to it with
 * `aria-describedby`, so it is read with the cell instead of announced.
 */
export function CellError({ id, message }: { id: string; message: string }) {
  const ref = useFloatingMessage(message);
  return (
    <span
      ref={ref}
      id={id}
      className="gridly-cell-error"
      style={{
        position: "absolute",
        top: "100%",
        left: 0,
        zIndex: MESSAGE_Z_INDEX,
        width: "max-content",
        pointerEvents: "none",
      }}
    >
      {message}
    </span>
  );
}

/** Keeps a message below or above its cell, whichever stays inside the grid. */
function useFloatingMessage(message: string) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const grid = element?.closest(".gridly-grid");
    if (!element || !grid) return;
    Object.assign(element.style, { top: "100%", bottom: "auto", left: "0", right: "auto" });
    const view = grid.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    if (rect.bottom > view.top + grid.clientTop + grid.clientHeight) {
      Object.assign(element.style, { top: "auto", bottom: "100%" });
    }
    if (rect.right > view.left + grid.clientLeft + grid.clientWidth) {
      Object.assign(element.style, { left: "auto", right: "0" });
    }
  }, [message]);

  return ref;
}
