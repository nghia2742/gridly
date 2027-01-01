import { describe, expect, it } from "vitest";
import type { BatchCellEdit } from "@niano/gridly-core";
import type { GridColumnMeta } from "../components/types.js";
import { pasteTsv } from "./paste.js";

type Row = { id: string; name: string; qty: number };

const rows = [
  { id: "r1", original: { id: "r1", name: "Apple", qty: 1 } },
  { id: "r2", original: { id: "r2", name: "Banana", qty: 2 } },
  { id: "r3", original: { id: "r3", name: "Cherry", qty: 3 } },
];
const columns: GridColumnMeta[] = [
  { id: "name", editable: true },
  { id: "qty", editable: true },
  { id: "note" },
];
const orders = {
  rows: {
    count: rows.length,
    idAt: (position: number) => rows[position]?.id,
    rowAt: (position: number) => rows[position]?.original,
    positionOf: (id: string) => rows.findIndex((row) => row.id === id),
  },
  columnIds: ["name", "qty", "note"],
};
const policy = { kindValue: (_rowId: string, _columnId: string, current: unknown) => current };

function run(
  tsv: string,
  anchor = { rowId: "r1", columnId: "name" },
  write: (edits: BatchCellEdit[]) => boolean = () => true,
  cols = columns,
) {
  const written: BatchCellEdit[][] = [];
  const result = pasteTsv<Row>({
    tsv,
    anchor,
    orders,
    columns: cols,
    policy,
    write: (edits) => {
      written.push(edits);
      return write(edits);
    },
  });
  return { result, written };
}

describe("pasteTsv", () => {
  it("maps the matrix from the anchor and writes it in one call", () => {
    const { result, written } = run("X\t9\nY\t8", { rowId: "r2", columnId: "name" });
    expect(result).toEqual({ ok: true });
    expect(written).toHaveLength(1);
    expect(written[0]).toEqual([
      { rowId: "r2", columnId: "name", value: "X" },
      { rowId: "r2", columnId: "qty", value: 9 },
      { rowId: "r3", columnId: "name", value: "Y" },
      { rowId: "r3", columnId: "qty", value: 8 },
    ]);
  });

  // 130,000 rows and up overflowed the stack, and nothing was pasted.
  it("takes a block of half a million rows", () => {
    const { result, written } = run("x\n".repeat(500_000));
    expect(result.ok).toBe(true);
    expect(written[0]).toHaveLength(rows.length);
  });

  it("clips at the last row and column without extending", () => {
    const { written } = run("a\tb\tc\td\ne\nf\ng\nh", { rowId: "r3", columnId: "qty" });
    expect(written[0]).toEqual([{ rowId: "r3", columnId: "qty", value: "a" }]);
  });

  it("skips read-only columns and keeps the rest aligned", () => {
    const { written } = run("X\t5\tnope");
    expect(written[0]?.map((edit) => edit.columnId)).toEqual(["name", "qty"]);
  });

  it("reports an error when every target is read-only", () => {
    const { result, written } = run("x", { rowId: "r1", columnId: "note" });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/read-only/);
    expect(written).toEqual([]);
  });

  it("keeps an invalid number as the text that was pasted", () => {
    const { result, written } = run("X\tabc");
    expect(result).toEqual({ ok: true });
    expect(written[0]?.[1]).toEqual({ rowId: "r1", columnId: "qty", value: "abc" });
  });

  it("does nothing for empty text", () => {
    const { result, written } = run("");
    expect(result).toEqual({ ok: true });
    expect(written).toEqual([]);
  });

  it("fails when the anchor is not visible", () => {
    const { result, written } = run("x", { rowId: "gone", columnId: "name" });
    expect(result).toEqual({ ok: false, error: "Paste rejected: the target cell is not visible" });
    expect(written).toEqual([]);
  });

  it("fails when the data changed under the write", () => {
    const { result } = run("x", undefined, () => false);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/data has changed/);
  });

  it("reads the cell kind from the policy, not the displayed value", () => {
    const written: BatchCellEdit[][] = [];
    pasteTsv<Row>({
      tsv: "7",
      anchor: { rowId: "r1", columnId: "qty" },
      orders: {
        ...orders,
        rows: {
          ...orders.rows,
          rowAt: () => ({ id: "r1", name: "Apple", qty: "x" as never }),
        },
      },
      columns,
      policy: { kindValue: () => 5 },
      write: (edits) => written.push(edits) > 0,
    });
    expect(written[0]?.[0]?.value).toBe(7);
  });
});
