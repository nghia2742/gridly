import { useEffect } from "react";

/**
 * Lets the browser ask before the page is closed or reloaded. The listener is
 * only there while `active`: with one, browsers keep a page out of the
 * back/forward cache. The text is the browser's own, and moving between routes
 * inside an app does not trigger it.
 */
export function useLeaveWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Safari and older Chromium only ask when this is set.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
