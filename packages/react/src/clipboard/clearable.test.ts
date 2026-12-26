import { describe, expect, it } from "vitest";
import type { GridColumnMeta } from "../components/types.js";
import { canClear, clearEdits, type ClipboardTable } from "./clipboard.js";

const columns: GridColumnMeta[] = [
  { id: "locked", header: "Locked" },
  { id: "name", header: "Name", editable: true },
  { id: "note", header: "Note", editable: true },
];

/** A table of 100 rows that records which cells are asked whether they are selected. */
function watchedTable(selectedRows: string[]) {
  const asked: string[] = [];
  const read: string[] = [];
  const rows = Array.from({ length: 100 }, (_, index) => {
    const row = { id: `r${index}`, original: { locked: "l", name: "n", note: "t" } };
    return {
      id: row.id,
      getAllCells: () => {
        read.push(row.id);
        return columns.map((column) => ({
          column: { id: column.id },
          row,
          getIsSelected: () => {
            asked.push(`${row.id}:${column.id}`);
            return selectedRows.includes(row.id);
          },
        }));
      },
    };
  });
  const table = {
    getCellSelectionRowIds: () => selectedRows,
    getRowModel: () => ({ rows }),
  } as unknown as ClipboardTable;
  return { table, asked, read };
}

describe("finding the cells that cut and Delete can empty", () => {
  it("never asks a cell of a row without a selection", () => {
    const { table, asked, read } = watchedTable(["r40", "r70"]);
    expect(clearEdits(table, columns).map(({ rowId, columnId }) => `${rowId}:${columnId}`)).toEqual(
      ["r40:name", "r40:note", "r70:name", "r70:note"],
    );
    expect(read).toEqual(["r40", "r70"]);
    // A locked cell is not asked either.
    expect(asked).toEqual(["r40:name", "r40:note", "r70:name", "r70:note"]);
  });

  it("stops at the first editable selected cell to say there is one", () => {
    const { table, asked, read } = watchedTable(["r40", "r70"]);
    expect(canClear(table, columns)).toBe(true);
    expect(read).toEqual(["r40"]);
    expect(asked).toEqual(["r40:name"]);
  });

  it("reads no row while nothing is selected", () => {
    const { table, read } = watchedTable([]);
    expect(canClear(table, columns)).toBe(false);
    expect(read).toEqual([]);
  });
});
