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
const view = (list: { id: string; original: unknown }[]) => ({
  idAt: (position: number) => list[position]?.id,
  rowAt: (position: number) => list[position]?.original as never,
});
const bounds = (r0: number, r1: number, c0: number, c1: number) => ({
  minRowIndex: r0,
  maxRowIndex: r1,
  minColumnIndex: c0,
  maxColumnIndex: c1,
});

function run(
  source: ReturnType<typeof bounds>,
  target: ReturnType<typeof bounds>,
  ok = true,
  switched = false,
) {
  const written: BatchCellEdit[][] = [];
  const result = fillCells<Row>({
    source,
    target,
    columnIds,
    columns,
    rows: view(rows),
    switched,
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
      rows: view(flags),
      write: (edits) => {
        written.push(edits);
        return true;
      },
    });
    expect(written[0]?.map((edit) => edit.value)).toEqual([true, "open"]);
  });

  it("continues a series per column, down and up, and repeats the other columns", () => {
    const down = run(bounds(0, 1, 0, 1), bounds(2, 4, 0, 1));
    expect(down.written[0]?.map((edit) => edit.value)).toEqual(["a0", 2, "a1", 3, "a0", 4]);
    const up = run(bounds(4, 5, 1, 1), bounds(1, 3, 1, 1));
    expect(up.written[0]?.map((edit) => edit.value)).toEqual([1, 2, 3]);
  });

  it("swaps copy and series when switched", () => {
    const many = run(bounds(0, 1, 1, 1), bounds(2, 4, 1, 1), true, true);
    expect(many.written[0]?.map((edit) => edit.value)).toEqual([0, 1, 0]);
    const one = run(bounds(3, 3, 0, 1), bounds(4, 5, 0, 1), true, true);
    expect(one.written[0]?.map((edit) => edit.value)).toEqual(["a3", 4, "a3", 5]);
  });

  it("continues along a row, keeps counting over locked cells and never into a choice", () => {
    const original = { id: "r", m1: 10, m2: 20, m3: 0, m4: 0, m5: 0, m6: 0 };
    const written: BatchCellEdit[][] = [];
    const fill = (source: ReturnType<typeof bounds>, target: ReturnType<typeof bounds>) => {
      written.length = 0;
      fillCells({
        source,
        target,
        columnIds: ["m1", "m2", "m3", "m4", "m5", "m6"],
        columns: [
          { id: "m1", editable: true },
          { id: "m2", editable: true },
          { id: "m3", editable: () => false },
          { id: "m4", editable: true },
          { id: "m5", editable: true, editor: "select", options: [10, 20] },
          { id: "m6", editable: true },
        ],
        rows: view([{ id: "r", original }]),
        write: (edits) => {
          written.push(edits);
          return true;
        },
      });
      return written[0]?.map((edit) => [edit.columnId, edit.value]);
    };
    expect(fill(bounds(0, 0, 0, 1), bounds(0, 0, 2, 5))).toEqual([
      ["m4", 40],
      ["m5", 10],
      ["m6", 60],
    ]);
    expect(fill(bounds(0, 0, 3, 5), bounds(0, 0, 0, 1))).toEqual([
      ["m1", 0],
      ["m2", 0],
    ]);
  });

  it("reads text from another column as a paste does, and keeps what is not a value", () => {
    const euro = { style: "currency", currency: "EUR" } as const;
    const fill = (text: string, column: GridColumnMeta, current: unknown = null) => {
      const written: BatchCellEdit[] = [];
      fillCells({
        source: bounds(0, 0, 0, 0),
        target: bounds(0, 0, 0, 1),
        columnIds: ["text", "to"],
        columns: [{ id: "text" }, { ...column, editable: true }],
        rows: view([{ id: "r", original: { text, to: current } }]),
        write: (edits) => written.push(...edits) > 0,
        policy: { kindValue: (_row, _column, value) => value },
      });
      return written[0]?.value;
    };
    expect(fill("1 Feb 2026", { id: "to", editor: "date" })).toBe("2026-02-01");
    expect(fill("45%", { id: "to", format: { style: "percent" } })).toBe(0.45);
    expect(fill("1.200,50 €", { id: "to", format: euro, locale: "de-DE" })).toBe(1200.5);
    expect(fill("12", { id: "to", editor: "number" })).toBe(12);
    expect(fill("12", { id: "to" }, 5)).toBe(12);
    expect(fill("12", { id: "to" }, "x")).toBe("12");
    expect(fill("soon", { id: "to", editor: "date" })).toBe("soon");
    const options = [{ value: 1, label: "One" }];
    expect(fill("One", { id: "to", editor: "select", options })).toBe(1);
  });
});
