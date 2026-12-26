import { describe, expect, it } from "vitest";
import {
  changedBetween,
  LINEAGE_LIMIT,
  recordEdit,
  rowIndexOf,
  rowIndexWithIds,
  type RowIndex,
} from "./rowIndex.js";

type Row = { id: string; n: number };
const rowsOf = (count: number): Row[] =>
  Array.from({ length: count }, (_, n) => ({ id: `r${n}`, n }));

function counted() {
  const calls = { count: 0 };
  const getRowId = (row: Row) => {
    calls.count += 1;
    return row.id;
  };
  return { calls, getRowId };
}

/** `index.data` with other values in the rows at `touched`, recorded as an edit. */
function edit(index: RowIndex<Row>, ...touched: number[]): Row[] {
  const next = index.data.slice();
  for (const at of touched) next[at] = { ...next[at]!, n: next[at]!.n + 1 };
  recordEdit(index, next, touched);
  return next;
}

describe("rowIndexOf", () => {
  it("is one index per data array", () => {
    const data = rowsOf(3);
    const { getRowId } = counted();
    expect(rowIndexOf(data, getRowId)).toBe(rowIndexOf(data, getRowId));
    expect(rowIndexOf(data.slice(), getRowId)).not.toBe(rowIndexOf(data, getRowId));
  });

  it("reads an ID once, and all of them only when an ID is not known", () => {
    const { calls, getRowId } = counted();
    const index = rowIndexOf(rowsOf(10_000), getRowId);
    expect(index.idAt(7)).toBe("r7");
    expect(index.indexOf("r7")).toBe(7);
    expect(index.indexOf("r9000", 9000)).toBe(9000);
    expect(calls.count).toBe(2);
    expect(index.indexOf("r5")).toBe(5);
    expect(calls.count).toBe(10_000);
    expect(index.indexOf("none")).toBe(-1);
    expect(index.indexOf("r9999")).toBe(9999);
    expect(calls.count).toBe(10_000);
  });

  it("ignores a hint that is wrong or out of range", () => {
    const index = rowIndexOf(rowsOf(5), counted().getRowId);
    expect(index.indexOf("r3", 1)).toBe(3);
    expect(index.indexOf("r3", 99)).toBe(3);
    expect(index.indexOf("r3", -1)).toBe(3);
    expect(index.indexOf("none", 2)).toBe(-1);
  });

  it("gives an ID that two rows share to the first one", () => {
    const data = [
      { id: "a", n: 0 },
      { id: "b", n: 1 },
      { id: "a", n: 2 },
    ];
    expect(rowIndexOf(data, counted().getRowId).indexOf("a")).toBe(0);
  });

  it("keeps the IDs for a new getRowId that agrees, comparing them once", () => {
    const data = rowsOf(100);
    const first = rowIndexOf(data, counted().getRowId);
    first.indexOf("r99");
    const { calls, getRowId } = counted();
    expect(rowIndexOf(data, getRowId)).toBe(first);
    expect(rowIndexOf(data, getRowId)).toBe(first);
    expect(calls.count).toBe(100);
  });

  it("starts again for a getRowId that gives other IDs, so nothing stale is found", () => {
    const data = rowsOf(4);
    const before = rowIndexOf(data, counted().getRowId);
    expect(before.indexOf("r2")).toBe(2);
    const after = rowIndexOf(data, (row: Row) => `x${row.n}`);
    expect(after.identity).not.toBe(before.identity);
    expect(after.indexOf("r2")).toBe(-1);
    expect(after.indexOf("x2")).toBe(2);
  });

  it("finds the same rows however many IDs were looked up", () => {
    const index = rowIndexOf(rowsOf(50), counted().getRowId);
    for (let at = 49; at >= 0; at -= 1) {
      expect(index.indexOf(`r${at}`)).toBe(at);
      expect(index.indexOf(`none${at}`)).toBe(-1);
    }
  });

  it("takes IDs that were just read", () => {
    const { calls, getRowId } = counted();
    const data = rowsOf(3);
    rowIndexWithIds(data, getRowId, ["r0", "r1", "r2"]);
    expect(rowIndexOf(data, getRowId).indexOf("r1")).toBe(1);
    expect(calls.count).toBe(0);
  });
});

describe("lineage", () => {
  it("carries the IDs over an edit, reading only the edited rows", () => {
    const { calls, getRowId } = counted();
    const first = rowIndexOf(rowsOf(1000), getRowId);
    first.indexOf("r999");
    calls.count = 0;
    const next = edit(first, 4, 8);
    expect(rowIndexOf(next, getRowId).indexOf("r500")).toBe(500);
    expect(calls.count).toBe(2);
    expect(rowIndexOf(next, getRowId).identity).toBe(first.identity);
  });

  it("names the rows that changed over several edits, each once", () => {
    const { getRowId } = counted();
    const data = rowsOf(10);
    const one = edit(rowIndexOf(data, getRowId), 7, 2);
    const two = edit(rowIndexOf(one, getRowId), 2, 5);
    expect(changedBetween(data, data)).toEqual([]);
    expect(changedBetween(data, one)).toEqual([2, 7]);
    expect(changedBetween(data, two)).toEqual([2, 5, 7]);
    expect(changedBetween(one, two)).toEqual([2, 5]);
  });

  it("is null for arrays it knows nothing about, and backwards", () => {
    const { getRowId } = counted();
    const data = rowsOf(3);
    const next = edit(rowIndexOf(data, getRowId), 1);
    expect(changedBetween(data, data.slice())).toBeNull();
    expect(changedBetween(next, data)).toBeNull();
  });

  it("lets old arrays go after a number of edits", () => {
    const { getRowId } = counted();
    const versions = [rowsOf(3)];
    for (let n = 0; n < LINEAGE_LIMIT + 3; n += 1) {
      versions.push(edit(rowIndexOf(versions.at(-1)!, getRowId), 0));
    }
    const last = versions.at(-1)!;
    expect(changedBetween(versions.at(-LINEAGE_LIMIT)!, last)).toEqual([0]);
    expect(changedBetween(versions.at(-LINEAGE_LIMIT - 1)!, last)).toBeNull();
    expect(changedBetween(versions[0]!, last)).toBeNull();
  });

  it("is not recorded when an edited row gets another ID or the row count differs", () => {
    const { getRowId } = counted();
    const data = rowsOf(3);
    const index = rowIndexOf(data, getRowId);
    const renamed = [data[0]!, { id: "other", n: 1 }, data[2]!];
    recordEdit(index, renamed, [1]);
    expect(changedBetween(data, renamed)).toBeNull();
    expect(rowIndexOf(renamed, getRowId).indexOf("other")).toBe(1);
    const longer = [...data, { id: "r3", n: 3 }];
    recordEdit(index, longer, [3]);
    expect(changedBetween(data, longer)).toBeNull();
  });
});
