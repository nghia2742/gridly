import { describe, it, expect } from "vitest";
import { rangeBounds, rangeAddresses, rangeContains, type RangeBounds } from "./range.js";
import { cellAddress } from "../types/identity.js";

const rowOrder = ["r1", "r2", "r3"];
const columnOrder = ["c1", "c2", "c3"];

describe("rangeBounds", () => {
  it("resolves corners in any order to min/max bounds", () => {
    const anchor = cellAddress("r1", "c1");
    const focus = cellAddress("r3", "c3");
    expect(rangeBounds(anchor, focus, rowOrder, columnOrder)).toEqual({
      minRowIndex: 0,
      maxRowIndex: 2,
      minColumnIndex: 0,
      maxColumnIndex: 2,
    });
    expect(rangeBounds(focus, anchor, rowOrder, columnOrder)).toEqual({
      minRowIndex: 0,
      maxRowIndex: 2,
      minColumnIndex: 0,
      maxColumnIndex: 2,
    });
  });

  it("single-cell range collapses to one cell", () => {
    const bounds = rangeBounds(
      cellAddress("r2", "c2"),
      cellAddress("r2", "c2"),
      rowOrder,
      columnOrder,
    );
    expect(bounds).toEqual({
      minRowIndex: 1,
      maxRowIndex: 1,
      minColumnIndex: 1,
      maxColumnIndex: 1,
    });
  });

  it("partial rectangle respects corner positions", () => {
    const bounds = rangeBounds(
      cellAddress("r2", "c1"),
      cellAddress("r3", "c2"),
      rowOrder,
      columnOrder,
    );
    expect(bounds).toEqual({
      minRowIndex: 1,
      maxRowIndex: 2,
      minColumnIndex: 0,
      maxColumnIndex: 1,
    });
  });

  it("returns undefined for unknown corners", () => {
    expect(
      rangeBounds(cellAddress("missing", "c1"), cellAddress("r2", "c2"), rowOrder, columnOrder),
    ).toBeUndefined();
    expect(
      rangeBounds(cellAddress("r1", "missing"), cellAddress("r2", "c2"), rowOrder, columnOrder),
    ).toBeUndefined();
  });
});

describe("rangeAddresses", () => {
  it("enumerates row-major inside bounds", () => {
    const bounds: RangeBounds = {
      minRowIndex: 0,
      maxRowIndex: 1,
      minColumnIndex: 1,
      maxColumnIndex: 2,
    };
    const addresses = rangeAddresses(bounds, rowOrder, columnOrder);
    expect(addresses).toEqual([
      { rowId: "r1", columnId: "c2" },
      { rowId: "r1", columnId: "c3" },
      { rowId: "r2", columnId: "c2" },
      { rowId: "r2", columnId: "c3" },
    ]);
  });

  it("single cell enumerates one address", () => {
    const bounds: RangeBounds = {
      minRowIndex: 1,
      maxRowIndex: 1,
      minColumnIndex: 1,
      maxColumnIndex: 1,
    };
    expect(rangeAddresses(bounds, rowOrder, columnOrder)).toEqual([
      { rowId: "r2", columnId: "c2" },
    ]);
  });
});

describe("rangeContains", () => {
  it("includes boundary cells", () => {
    const bounds = rangeBounds(
      cellAddress("r1", "c1"),
      cellAddress("r2", "c2"),
      rowOrder,
      columnOrder,
    );
    expect(bounds).not.toBeUndefined();
    if (!bounds) throw new Error("unreachable");
    expect(rangeContains(bounds, cellAddress("r1", "c1"), rowOrder, columnOrder)).toBe(true);
    expect(rangeContains(bounds, cellAddress("r2", "c2"), rowOrder, columnOrder)).toBe(true);
  });

  it("excludes cells outside", () => {
    const bounds = rangeBounds(
      cellAddress("r1", "c1"),
      cellAddress("r2", "c2"),
      rowOrder,
      columnOrder,
    );
    if (!bounds) throw new Error("unreachable");
    expect(rangeContains(bounds, cellAddress("r3", "c3"), rowOrder, columnOrder)).toBe(false);
  });

  it("returns false for unknown ids", () => {
    const bounds: RangeBounds = {
      minRowIndex: 0,
      maxRowIndex: 0,
      minColumnIndex: 0,
      maxColumnIndex: 0,
    };
    expect(rangeContains(bounds, cellAddress("missing", "c1"), rowOrder, columnOrder)).toBe(false);
  });
});

describe("reorder survival", () => {
  it("keeps corner-pinned ranges valid after row reordering", () => {
    const anchor = cellAddress("r1", "c1");
    const focus = cellAddress("r3", "c3");
    const before = rangeBounds(anchor, focus, rowOrder, columnOrder);
    expect(before).not.toBeUndefined();
    if (!before) throw new Error("unreachable");

    const reversedRows = ["r3", "r2", "r1"];
    const after = rangeBounds(anchor, focus, reversedRows, columnOrder);
    expect(after).not.toBeUndefined();
    if (!after) throw new Error("unreachable");

    // Corners stay pinned to their rows; the rectangle recomputes between them.
    expect(after.minRowIndex).toBe(0);
    expect(after.maxRowIndex).toBe(2);
    expect(rangeContains(after, cellAddress("r2", "c2"), reversedRows, columnOrder)).toBe(true);
    expect(rangeContains(after, cellAddress("r1", "c3"), reversedRows, columnOrder)).toBe(true);
  });

  it("enumeration follows the new visual order without losing identities", () => {
    const bounds: RangeBounds = {
      minRowIndex: 0,
      maxRowIndex: 2,
      minColumnIndex: 0,
      maxColumnIndex: 0,
    };
    const reversedRows = ["r3", "r2", "r1"];
    const addresses = rangeAddresses(bounds, reversedRows, columnOrder);
    expect(addresses.map((address) => address.rowId)).toEqual(["r3", "r2", "r1"]);
  });
});
