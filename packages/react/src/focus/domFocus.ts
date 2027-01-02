/** DOM helpers for moving focus and scroll position with the active cell. */

const INTERACTIVE =
  'a[href], button, input, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** Whether the element, or something inside it, has DOM focus. */
export function focusWithin(element: Element): boolean {
  return element.contains(element.ownerDocument.activeElement);
}

/**
 * Whether the event target is (or sits in) a control of its own, such as a
 * button returned by a cell renderer, rather than plain cell content.
 */
export function isInteractiveTarget(target: Element, cell?: Element): boolean {
  // The address of a link cell is its content; it opens with a gesture of its own.
  if (target.closest("[data-gridly-link]") !== null) return false;
  const control = target.closest(INTERACTIVE);
  return control !== null && control !== cell && !control.matches('[role="gridcell"]');
}

/** Whether Tab would go to something inside this element. */
export function hasTabStop(element: Element): boolean {
  return Array.from(element.querySelectorAll<HTMLElement>(INTERACTIVE)).some(
    (control) => control.tabIndex >= 0 && !control.matches(":disabled"),
  );
}

/** Ctrl or Cmd is held: the gesture that opens the address of a link cell. */
export function isLinkGesture(event: { ctrlKey: boolean; metaKey: boolean }): boolean {
  return event.ctrlKey || event.metaKey;
}

/** Opens the address of the link cell a key was pressed on; false when it shows none. */
export function openCellLink(target: EventTarget): boolean {
  if (!(target instanceof HTMLTableCellElement)) return false;
  const link = target.querySelector<HTMLElement>(".gridly-link-open, .gridly-file");
  link?.click();
  return link !== null;
}

/** Whether keyboard focus can land on this element. */
export function isFocusTarget(element: HTMLElement): boolean {
  return (
    element.matches(INTERACTIVE) &&
    !element.matches(':disabled, input[type="hidden"], [tabindex="-1"]')
  );
}

/** Height a sticky header or totals row covers; 0 when it scrolls along. */
export function stickyHeight(element: HTMLElement | null): number {
  const sticky = element !== null && getComputedStyle(element).position === "sticky";
  return sticky ? element.getBoundingClientRect().height : 0;
}

/**
 * Scrolls only the grid's own container, by the smallest amount that shows the
 * whole cell. A sticky header covers the top of the container, so the visible
 * area starts below it, and it ends above a sticky totals row. The page itself never scrolls. Distances round up,
 * because browsers may drop the fraction and leave the cell partly clipped.
 */
export function scrollCellIntoView(
  container: HTMLElement,
  header: HTMLElement | null,
  cell: HTMLElement,
  pinnedWidth: { left: number; right: number } = { left: 0, right: 0 },
  /** Height of a bar above the header that also stays in view. */
  barHeight = 0,
  footer: HTMLElement | null = null,
): void {
  const containerRect = container.getBoundingClientRect();
  const cellRect = cell.getBoundingClientRect();

  const viewTop = containerRect.top + container.clientTop;
  const top = viewTop + barHeight + stickyHeight(header);
  const bottom = viewTop + container.clientHeight - stickyHeight(footer);
  if (cellRect.top < top) {
    container.scrollTop -= Math.ceil(top - cellRect.top);
  } else if (cellRect.bottom > bottom) {
    // A cell taller than the view keeps its top edge visible.
    container.scrollTop += Math.ceil(Math.min(cellRect.bottom - bottom, cellRect.top - top));
  }

  // A pinned column is always in view; the others scroll between the pinned ones.
  if (cell.dataset.pinned === undefined) scrollColumnIntoView(container, cell, pinnedWidth);
}

/** The sideways part of `scrollCellIntoView`, for a data or header cell that is not pinned. */
export function scrollColumnIntoView(
  container: HTMLElement,
  cell: HTMLElement,
  pinnedWidth: { left: number; right: number },
): void {
  const cellRect = cell.getBoundingClientRect();
  const viewLeft = container.getBoundingClientRect().left + container.clientLeft;
  const left = viewLeft + pinnedWidth.left;
  const right = viewLeft + container.clientWidth - pinnedWidth.right;
  if (cellRect.left < left) {
    container.scrollLeft -= Math.ceil(left - cellRect.left);
  } else if (cellRect.right > right) {
    container.scrollLeft += Math.ceil(Math.min(cellRect.right - right, cellRect.left - left));
  }
}
