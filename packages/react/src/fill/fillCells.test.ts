import { describe, expect, it } from "vitest";
import type { BatchCellEdit } from "@niano/gridly-core";
import type { GridColumnMeta } from "../components/types.js";
import { fillCells } from "./fillCells.js";

type Row = { id: string; a: string; b: number };

const rows = Array.from({ length: 6 }, (_, i) => ({
  id: `r${i}`,
  original: { id: `r${i}`, a: `a${i}`, b: i },
}));
const columns: GridColumnMeta[] = [
  { id: "a", editable: true },
  { id: "b", editable: true },
  { id: "c" },
];
const columnIds = ["a", "b", "c"];
const bounds = (r0: number, r1: number, c0: number, c1: number) => ({
  minRowIndex: r0,
  maxRowIndex: r1,
  minColumnIndex: c0,
  maxColumnIndex: c1,
});

function run(source: ReturnType<typeof bounds>, target: ReturnType<typeof bounds>, ok = true) {
  const written: BatchCellEdit[][] = [];
  const result = fillCells<Row>({
    source,
    target,
    columnIds,
    columns,
    displayedRows: rows,
    write: (edits) => {
      written.push(edits);
      return ok;
    },
  });
  return { result, written };
}

describe("fillCells", () => {
  it("copies one cell over the target without changing its type", () => {
    const { result, written } = run(bounds(0, 0, 1, 1), bounds(0, 3, 1, 1));
    expect(result).toEqual({ ok: true });
    expect(written[0]?.map((edit) => edit.value)).toEqual([0, 0, 0, 0]);
  });

  it("repeats a pattern, also backwards", () => {
    const { written } = run(bounds(4, 5, 0, 0), bounds(0, 3, 0, 0));
    expect(written[0]?.map((edit) => edit.value)).toEqual(["a4", "a5", "a4", "a5"]);
  });

  it("writes everything with one call, so it is one undo step", () => {
    const { written } = run(bounds(0, 0, 0, 1), bounds(1, 4, 0, 1));
    expect(written).toHaveLength(1);
    expect(written[0]).toHaveLength(8);
  });

  it("skips read-only columns without shifting the pattern", () => {
    const { written } = run(bounds(0, 0, 0, 2), bounds(1, 1, 0, 2));
    expect(written[0]?.map((edit) => edit.columnId)).toEqual(["a", "b"]);
  });

  it("reports an error when every target cell is read-only", () => {
    const { result, written } = run(bounds(0, 0, 2, 2), bounds(1, 2, 2, 2));
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/read-only/);
    expect(written).toEqual([]);
  });

  it("keeps values the column would reject", () => {
    const { result, written } = run(bounds(0, 0, 0, 0), bounds(0, 2, 1, 1));
    expect(result).toEqual({ ok: true });
    expect(written[0]?.map((edit) => edit.value)).toEqual(["a0", "a0", "a0"]);
  });

  it("fails when the data changed under the write", () => {
    const { result } = run(bounds(0, 0, 0, 0), bounds(1, 2, 0, 0), false);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/data has changed/);
  });

  it("repeats checkbox and select values as they are", () => {
    const flags = [true, false, true].map((done, i) => ({
      id: `r${i}`,
      original: { id: `r${i}`, done, status: ["open", "wip", "open"][i] },
    }));
    const written: BatchCellEdit[][] = [];
    fillCells({
      source: bounds(0, 1, 0, 1),
      target: bounds(2, 2, 0, 1),
      columnIds: ["done", "status"],
      columns: [
        { id: "done", editable: true, editor: "checkbox" },
        { id: "status", editable: true, editor: "select", options: ["open", "wip"] },
      ],
      displayedRows: flags,
      write: (edits) => {
        written.push(edits);
        return true;
      },
    });
    expect(written[0]?.map((edit) => edit.value)).toEqual([true, "open"]);
  });
});
