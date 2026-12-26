/** Reports scrolls and size changes of a scroll container; returns what stops it. */
export function observeViewport(
  element: HTMLElement,
  onScroll: () => void,
  onResize: () => void,
): () => void {
  element.addEventListener("scroll", onScroll, { passive: true });
  const view = element.ownerDocument.defaultView;
  const observer =
    view === null || view.ResizeObserver === undefined ? null : new view.ResizeObserver(onResize);
  observer?.observe(element);
  onResize();
  return () => {
    element.removeEventListener("scroll", onScroll);
    observer?.disconnect();
  };
}
