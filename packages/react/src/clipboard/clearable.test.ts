import { describe, expect, it } from "vitest";
import type { GridColumnMeta } from "../components/types.js";
import { canClear, clearEdits, type CellBlock } from "./clipboard.js";

const columns: GridColumnMeta[] = [
  { id: "locked", header: "Locked" },
  { id: "name", header: "Name", editable: true },
  { id: "note", header: "Note", editable: true },
];

/** 100 rows that record which of them are read; `selected` are whole rows. */
function watchedBlock(selected: number[]) {
  const read: string[] = [];
  const block: CellBlock = {
    rows: {
      idAt: (position) => `r${position}`,
      rowAt: (position) => {
        read.push(`r${position}`);
        return { locked: "l", name: "n", note: "t" };
      },
    },
    columnIds: columns.map(({ id }) => id),
    bounds: selected.map((row) => ({
      minRowIndex: row,
      maxRowIndex: row,
      minColumnIndex: 0,
      maxColumnIndex: 2,
    })),
    from: 0,
    to: 100,
  };
  return { block, read };
}

describe("finding the cells that cut and Delete can empty", () => {
  it("never reads a row without a selection", () => {
    const { block, read } = watchedBlock([40, 70]);
    expect(clearEdits(block, columns).map(({ rowId, columnId }) => `${rowId}:${columnId}`)).toEqual(
      ["r40:name", "r40:note", "r70:name", "r70:note"],
    );
    expect(read).toEqual(["r40", "r70"]);
  });

  it("stops at the first editable selected cell to say there is one", () => {
    const { block, read } = watchedBlock([40, 70]);
    expect(canClear(block, columns)).toBe(true);
    expect(read).toEqual(["r40"]);
  });

  it("reads no row while nothing is selected", () => {
    const { block, read } = watchedBlock([]);
    expect(canClear(block, columns)).toBe(false);
    expect(read).toEqual([]);
  });
});
