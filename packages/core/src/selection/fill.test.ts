import { describe, expect, it } from "vitest";
import { fillSourceCell, fillTarget } from "./fill.js";

const bounds = (rows: [number, number], columns: [number, number]) => ({
  minRowIndex: rows[0],
  maxRowIndex: rows[1],
  minColumnIndex: columns[0],
  maxColumnIndex: columns[1],
});
const source = bounds([4, 5], [2, 3]);
const at = (rowIndex: number, columnIndex: number) => ({ rowIndex, columnIndex });

describe("fillTarget", () => {
  it("is null on the source, including when dragging back into it", () => {
    expect(fillTarget(source, at(5, 3))).toBeNull();
    expect(fillTarget(source, at(4, 2))).toBeNull();
  });

  it("extends along one axis in all four directions", () => {
    expect(fillTarget(source, at(9, 3))).toEqual(bounds([6, 9], [2, 3]));
    expect(fillTarget(source, at(0, 3))).toEqual(bounds([0, 3], [2, 3]));
    expect(fillTarget(source, at(5, 6))).toEqual(bounds([4, 5], [4, 6]));
    expect(fillTarget(source, at(5, 0))).toEqual(bounds([4, 5], [0, 1]));
  });

  it("follows the longer axis on a diagonal drag, vertical on a tie", () => {
    expect(fillTarget(source, at(6, 6))).toEqual(bounds([4, 5], [4, 6]));
    expect(fillTarget(source, at(8, 4))).toEqual(bounds([6, 8], [2, 3]));
    expect(fillTarget(source, at(6, 4))).toEqual(bounds([6, 6], [2, 3]));
  });
});

describe("fillSourceCell", () => {
  it("repeats a multi-cell pattern downwards and continues it backwards", () => {
    const pattern = bounds([4, 6], [0, 0]);
    const rows = (targets: number[]) =>
      targets.map((row) => fillSourceCell(pattern, at(row, 0)).rowIndex);
    expect(rows([7, 8, 9, 10])).toEqual([4, 5, 6, 4]);
    expect(rows([3, 2, 1, 0])).toEqual([6, 5, 4, 6]);
  });

  it("repeats across columns", () => {
    expect(fillSourceCell(source, at(5, 4))).toEqual(at(5, 2));
    expect(fillSourceCell(source, at(4, 1))).toEqual(at(4, 3));
  });
});
