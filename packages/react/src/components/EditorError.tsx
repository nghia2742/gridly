import { createContext, useContext, useLayoutEffect, useRef, type CSSProperties } from "react";

/**
 * The editor covers its cell instead of taking part in the table layout, so
 * opening one never changes the width of a column or the height of a row.
 */
export const EDITOR_STYLE: CSSProperties = { position: "absolute", inset: 0 };

/**
 * Width of the pinned columns a cell scrolls under, so that its message can stay
 * clear of them. Null in a pinned cell, which does not scroll sideways.
 */
export const MessageInset = createContext<{ left: number; right: number } | null>(null);

/**
 * Validation message of the open editor. It floats next to the cell, so it
 * never changes the size of the row, and flips to stay inside the grid.
 */
export function EditorError({ message }: { message: string }) {
  const { anchorRef, ref, style } = useFloatingMessage(message);
  return (
    <div ref={anchorRef} style={ANCHOR_STYLE}>
      <span
        ref={ref}
        role="alert"
        aria-live="polite"
        className="gridly-editor-error"
        style={{ ...style, pointerEvents: "auto" }}
      >
        {message}
      </span>
    </div>
  );
}

/**
 * Error of the active cell in a form. The cell refers to it with
 * `aria-describedby`, so it is read with the cell instead of announced.
 */
export function CellError({ id, message }: { id: string; message: string }) {
  const { anchorRef, ref, style } = useFloatingMessage(message);
  return (
    <div ref={anchorRef} style={ANCHOR_STYLE}>
      <span ref={ref} id={id} className="gridly-cell-error" style={style}>
        {message}
      </span>
    </div>
  );
}

/**
 * As wide as the cell, so a message that sticks beside a pinned column stops at
 * the edge of its cell and leaves with it. Above the next rows, below pinned
 * cells (2).
 */
const ANCHOR_STYLE: CSSProperties = {
  position: "absolute",
  top: "100%",
  left: 0,
  right: 0,
  zIndex: 1,
  display: "flex",
  pointerEvents: "none",
};

/** Keeps a message below or above its cell, whichever stays inside the grid. */
function useFloatingMessage(message: string) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const inset = useContext(MessageInset);
  const insetRight = inset?.right ?? 0;

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const element = ref.current;
    const grid = element?.closest(".gridly-grid");
    if (!anchor || !element || !grid) return;
    Object.assign(anchor.style, { top: "100%", bottom: "auto", justifyContent: "flex-start" });
    const view = grid.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    if (rect.bottom > view.top + grid.clientTop + grid.clientHeight) {
      Object.assign(anchor.style, { top: "auto", bottom: "100%" });
    }
    if (rect.right > view.left + grid.clientLeft + grid.clientWidth - insetRight) {
      anchor.style.justifyContent = "flex-end";
    }
  }, [message, insetRight]);

  const style: CSSProperties = {
    flex: "none",
    width: "max-content",
    ...(inset ? { position: "sticky", left: inset.left, right: inset.right } : {}),
  };
  return { anchorRef, ref, style };
}
