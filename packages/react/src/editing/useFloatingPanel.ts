import { useLayoutEffect, type RefObject } from "react";

/** Space between the panel and its cell or the edge of the window, in pixels. */
const GAP = 4;

/** Narrowest panel in pixels, for an editor of a narrow column. */
const MIN_WIDTH = 240;

/** Placed by `useFloatingPanel`; without these the browser centers a popover. */
export const FLOATING_STYLE = {
  position: "fixed",
  right: "auto",
  bottom: "auto",
  margin: 0,
  zIndex: 10,
} as const;

/**
 * Floats a panel of an open editor over the page, next to its cell: `over` it
 * from its top left corner, or `beside` it, below or above. It is in the top
 * layer where the browser has one, so neither the grid nor anything around it
 * clips it, while it stays inside the cell in the DOM.
 */
export function useFloatingPanel(
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  placement: "over" | "beside",
  /** For a panel that should not grow as wide as a wide cell. */
  widest = Infinity,
): void {
  const place = () => {
    const panel = panelRef.current;
    const anchor = anchorRef.current?.getBoundingClientRect();
    const view = panel?.ownerDocument.defaultView;
    if (panel == null || anchor === undefined || view == null) return;
    const { clientWidth, clientHeight } = panel.ownerDocument.documentElement;
    // A phone's keyboard covers the page without making it smaller.
    const visible = view.visualViewport;
    const bottom = visible == null ? clientHeight : visible.offsetTop + visible.height;
    panel.style.minWidth = `${Math.min(widest, Math.max(anchor.width, MIN_WIDTH))}px`;
    const { width, height } = panel.getBoundingClientRect();
    const left = Math.max(GAP, Math.min(anchor.left, clientWidth - width - GAP));
    let top = placement === "over" ? anchor.top : anchor.bottom + GAP;
    if (top + height + GAP > bottom) {
      const above = anchor.top - height - GAP;
      top = placement === "beside" && above >= GAP ? above : bottom - height - GAP;
    }
    panel.style.left = `${left}px`;
    panel.style.top = `${Math.max(GAP, top)}px`;
  };

  useLayoutEffect(() => {
    const panel = panelRef.current;
    // Set here and not as an attribute, because it hides an element that is not shown,
    // and React 18 does not know it.
    if (panel !== null && typeof panel.showPopover === "function") {
      panel.popover = "manual";
      panel.showPopover();
    }
    const view = panel?.ownerDocument.defaultView;
    if (panel === null || view == null) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    // The grid or the page scrolls under the panel.
    view.document.addEventListener("scroll", place, { signal, capture: true, passive: true });
    view.addEventListener("resize", place, { signal });
    view.visualViewport?.addEventListener("resize", place, { signal });
    return () => listeners.abort();
  }, []);

  // Its size changes with what it shows.
  useLayoutEffect(place);
}
