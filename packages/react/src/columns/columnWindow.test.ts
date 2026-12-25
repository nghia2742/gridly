import { describe, expect, it } from "vitest";
import { columnSlots, scrollLeftForColumn } from "./columnWindow.js";
import { columnLayout } from "./layout.js";

const ids = Array.from({ length: 10 }, (_, index) => `c${index}`);
const layoutOf = (pinning = { left: [] as string[], right: [] as string[] }) =>
  columnLayout(
    ids,
    ids.map((id) => ({ id, width: 100 })),
    {},
    pinning,
  );

describe("columnSlots", () => {
  it("renders every column without a window", () => {
    const slots = columnSlots(layoutOf().columns, null);
    expect(slots).toHaveLength(10);
    expect(slots.every((slot) => slot.kind === "column")).toBe(true);
  });

  it("replaces each run of unmounted columns with one gap as wide as the run", () => {
    const slots = columnSlots(layoutOf().columns, new Set([2, 3, 8]));
    expect(slots).toEqual([
      { kind: "gap", key: "gap-0", width: 200 },
      { kind: "column", index: 2 },
      { kind: "column", index: 3 },
      { kind: "gap", key: "gap-4", width: 400 },
      { kind: "column", index: 8 },
      { kind: "gap", key: "gap-9", width: 100 },
    ]);
  });

  it("always renders pinned columns", () => {
    const layout = layoutOf({ left: ["c0"], right: ["c9"] });
    const slots = columnSlots(layout.columns, new Set([5]));
    expect(slots.flatMap((slot) => (slot.kind === "column" ? [slot.index] : []))).toEqual([
      0, 5, 9,
    ]);
  });
});

describe("scrollLeftForColumn", () => {
  const view = (scrollLeft: number) => ({ scrollLeft, clientWidth: 400 });

  it("keeps the scroll position for a column already in view", () => {
    expect(scrollLeftForColumn(layoutOf(), "c1", view(0))).toBe(0);
  });

  it("scrolls right just enough to show a column past the right edge", () => {
    expect(scrollLeftForColumn(layoutOf(), "c8", view(0))).toBe(500);
  });

  it("scrolls left to a column before the left edge", () => {
    expect(scrollLeftForColumn(layoutOf(), "c1", view(500))).toBe(100);
  });

  it("keeps clear of the pinned columns", () => {
    const layout = layoutOf({ left: ["c0"], right: ["c9"] });
    // Visible between the pinned columns: x 100..300 at scrollLeft 0.
    expect(scrollLeftForColumn(layout, "c4", view(0))).toBe(200);
    expect(scrollLeftForColumn(layout, "c1", view(300))).toBe(0);
  });

  it("leaves pinned and unknown columns alone", () => {
    const layout = layoutOf({ left: ["c0"], right: [] });
    expect(scrollLeftForColumn(layout, "c0", view(300))).toBe(300);
    expect(scrollLeftForColumn(layout, "nope", view(300))).toBe(300);
  });
});
