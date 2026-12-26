export const ROW = 35;
export const COLUMN = 100;
export const HEIGHT = 400;

/**
 * Gives jsdom a simple layout for tests that measure cells: a header row, then
 * rows of equal height and columns of equal width, inside a grid at (0, 0).
 */
export function stubGridLayout(): void {
  for (const [name, value] of [
    ["clientHeight", HEIGHT],
    ["clientWidth", 800],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, name, { get: () => value, configurable: true });
  }
  const scrollTops = new WeakMap<Element, number>();
  Object.defineProperty(HTMLElement.prototype, "scrollTop", {
    configurable: true,
    get(this: HTMLElement) {
      return scrollTops.get(this) ?? 0;
    },
    set(this: HTMLElement, value: number) {
      scrollTops.set(this, Math.max(0, value));
      this.dispatchEvent(new Event("scroll"));
    },
  });
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const row = this.closest("tr");
    // With rows from a server `data-index` counts the loaded ones, and this every row.
    const place = row?.dataset.position ?? row?.dataset.index;
    if (row == null || place === undefined) {
      return this instanceof HTMLTableCellElement
        ? new DOMRect(this.cellIndex * COLUMN, 0, COLUMN, ROW)
        : new DOMRect(0, 0, 800, HEIGHT);
    }
    const scrolled = (this.closest(".gridly-grid") as HTMLElement).scrollTop;
    const top = ROW + Number(place) * ROW - scrolled;
    return this instanceof HTMLTableCellElement
      ? new DOMRect(this.cellIndex * COLUMN, top, COLUMN, ROW)
      : new DOMRect(0, top, 800, ROW);
  };
}
