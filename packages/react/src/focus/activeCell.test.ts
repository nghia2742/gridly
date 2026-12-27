import { describe, it, expect } from "vitest";
import { moveFocus, focusIsVisible, type FocusOrders } from "./activeCell.js";

/** The rows of a grid that shows these IDs, in this order. */
const rows = (ids: string[]): FocusOrders["rows"] => ({
  count: ids.length,
  idAt: (position) => ids[position],
  positionOf: (id) => ids.indexOf(id),
});

const orders: FocusOrders = {
  rows: rows(["r1", "r2", "r3"]),
  columnIds: ["c1", "c2", "c3"],
};

describe("moveFocus", () => {
  it("moves up and down by visible row positions", () => {
    expect(moveFocus({ rowId: "r2", columnId: "c2" }, "up", orders)).toEqual({
      rowId: "r1",
      columnId: "c2",
    });
    expect(moveFocus({ rowId: "r2", columnId: "c2" }, "down", orders)).toEqual({
      rowId: "r3",
      columnId: "c2",
    });
  });

  it("moves left and right by visible column positions", () => {
    expect(moveFocus({ rowId: "r2", columnId: "c2" }, "left", orders)).toEqual({
      rowId: "r2",
      columnId: "c1",
    });
    expect(moveFocus({ rowId: "r2", columnId: "c2" }, "right", orders)).toEqual({
      rowId: "r2",
      columnId: "c3",
    });
  });

  it("clamps at grid edges without wrapping", () => {
    expect(moveFocus({ rowId: "r1", columnId: "c1" }, "up", orders)).toEqual({
      rowId: "r1",
      columnId: "c1",
    });
    expect(moveFocus({ rowId: "r1", columnId: "c1" }, "left", orders)).toEqual({
      rowId: "r1",
      columnId: "c1",
    });
    expect(moveFocus({ rowId: "r3", columnId: "c3" }, "down", orders)).toEqual({
      rowId: "r3",
      columnId: "c3",
    });
    expect(moveFocus({ rowId: "r3", columnId: "c3" }, "right", orders)).toEqual({
      rowId: "r3",
      columnId: "c3",
    });
  });

  it("returns null when the active cell is not visible", () => {
    expect(moveFocus({ rowId: "missing", columnId: "c2" }, "down", orders)).toBeNull();
    expect(moveFocus({ rowId: "r2", columnId: "missing" }, "right", orders)).toBeNull();
  });

  it("recomputes positions after rows reorder while preserving identity", () => {
    const reversed: FocusOrders = {
      rows: rows(["r3", "r2", "r1"]),
      columnIds: ["c1", "c2", "c3"],
    };
    // r2 sits at index 1 in both orders; moving up yields r3 after the sort.
    expect(moveFocus({ rowId: "r2", columnId: "c2" }, "up", reversed)).toEqual({
      rowId: "r3",
      columnId: "c2",
    });
    expect(moveFocus({ rowId: "r2", columnId: "c2" }, "down", reversed)).toEqual({
      rowId: "r1",
      columnId: "c2",
    });
  });
});

describe("focusIsVisible", () => {
  it("keeps focus visible when rows reorder", () => {
    expect(focusIsVisible({ rowId: "r2", columnId: "c2" }, orders)).toBe(true);
    expect(
      focusIsVisible(
        { rowId: "r2", columnId: "c2" },
        { rows: rows(["r3", "r2", "r1"]), columnIds: ["c1", "c2", "c3"] },
      ),
    ).toBe(true);
  });

  it("loses focus when the row is removed or filtered", () => {
    expect(
      focusIsVisible(
        { rowId: "r2", columnId: "c2" },
        { rows: rows(["r1", "r3"]), columnIds: ["c1", "c2", "c3"] },
      ),
    ).toBe(false);
  });

  it("loses focus when the column is hidden", () => {
    expect(
      focusIsVisible(
        { rowId: "r2", columnId: "c2" },
        { rows: rows(["r1", "r2", "r3"]), columnIds: ["c1", "c3"] },
      ),
    ).toBe(false);
  });
});
