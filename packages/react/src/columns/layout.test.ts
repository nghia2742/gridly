import { describe, expect, it } from "vitest";
import { clampWidth, columnLayout, fullColumnOrder, moveColumn, pinColumn } from "./layout.js";

const columns = [
  { id: "a", width: 100 },
  { id: "b", width: 200 },
  { id: "c" },
  { id: "d", width: 50, minWidth: 80 },
];

describe("columnLayout", () => {
  it("uses the resized width, then the column width, then the default", () => {
    const layout = columnLayout(["a", "b", "c", "d"], columns, { b: 90 }, { left: [], right: [] });
    expect(layout.columns.map((column) => column.width)).toEqual([100, 90, 160, 80]);
    expect(layout.totalWidth).toBe(430);
    expect(layout.columns.map((column) => column.stretch)).toEqual([false, false, false, true]);
  });

  it("offsets pinned columns from their own side and marks the inner edge", () => {
    const pinning = { left: ["b", "a"], right: ["c", "d"] };
    const layout = columnLayout(["b", "a", "c", "d"], columns, {}, pinning);
    expect(layout.columns.map((column) => [column.id, column.offset, column.pinEdge])).toEqual([
      ["b", 0, false],
      ["a", 200, true],
      ["c", 80, true],
      ["d", 0, false],
    ]);
    expect(layout.pinnedWidth).toEqual({ left: 300, right: 240 });
  });

  it("stretches a column that no pinned offset depends on", () => {
    const stretched = (ids: string[], pinning: { left: string[]; right: string[] }) =>
      columnLayout(ids, columns, {}, pinning).columns.find((column) => column.stretch)?.id;
    expect(stretched(["a", "b", "c"], { left: ["a"], right: ["c"] })).toBe("b");
    expect(stretched(["a", "b"], { left: ["a", "b"], right: [] })).toBe("b");
    expect(stretched(["a", "b"], { left: [], right: ["a", "b"] })).toBe("a");
  });
});

describe("clampWidth", () => {
  it("rounds and keeps the width within the limits of the column", () => {
    expect(clampWidth(100.6, undefined)).toBe(101);
    expect(clampWidth(5, undefined)).toBe(60);
    expect(clampWidth(500, { maxWidth: 300 })).toBe(300);
  });
});

describe("moveColumn", () => {
  it("takes the place of the target in both directions", () => {
    expect(moveColumn(["a", "b", "c", "d"], "a", "c")).toEqual(["b", "c", "a", "d"]);
    expect(moveColumn(["a", "b", "c", "d"], "d", "b")).toEqual(["a", "d", "b", "c"]);
  });

  it("changes nothing for the same or an unknown column", () => {
    for (const [column, target] of [
      ["a", "a"],
      ["a", "x"],
      ["x", "a"],
    ] as const) {
      expect(moveColumn(["a", "b"], column, target)).toEqual(["a", "b"]);
    }
  });
});

describe("fullColumnOrder", () => {
  it("adds missing columns at the end and drops repeated ones", () => {
    expect(fullColumnOrder(["c", "a", "c"], columns)).toEqual(["c", "a", "b", "d"]);
  });
});

describe("pinColumn", () => {
  it("adds at the inner end, switches sides and unpins", () => {
    const start = { left: ["a"], right: ["d"] };
    expect(pinColumn(start, "b", "left")).toEqual({ left: ["a", "b"], right: ["d"] });
    expect(pinColumn(start, "c", "right")).toEqual({ left: ["a"], right: ["c", "d"] });
    expect(pinColumn(start, "a", "right")).toEqual({ left: [], right: ["a", "d"] });
    expect(pinColumn(start, "d", null)).toEqual({ left: ["a"], right: [] });
  });
});
