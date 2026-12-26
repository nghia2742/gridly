import { describe, expect, it } from "vitest";
import { diffRows } from "./diff.js";

const columns = [{ id: "name" }, { id: "qty", accessorKey: "amount" }];
const rows = (...data: Array<{ name: string; amount: number }>) =>
  data.map((entry, index) => ({ id: `r${index}`, data: entry }));

describe("diffRows", () => {
  it("reports changed cells by row and column ID, in current order", () => {
    const base = rows({ name: "a", amount: 1 }, { name: "b", amount: 2 });
    const current = [
      { id: "r1", data: { name: "B", amount: 2 } },
      { id: "r0", data: { name: "a", amount: 5 } },
    ];
    expect(diffRows(base, current, columns)).toEqual([
      { address: { rowId: "r1", columnId: "name" }, previous: "b", next: "B" },
      { address: { rowId: "r0", columnId: "qty" }, previous: 1, next: 5 },
    ]);
  });

  it("is empty when values return to the original, also in new row objects", () => {
    const base = rows({ name: "a", amount: 1 });
    expect(diffRows(base, rows({ name: "a", amount: 1 }), columns)).toEqual([]);
    expect(diffRows(base, base, columns)).toEqual([]);
  });

  it("compares with Object.is and leaves out rows found in only one version", () => {
    const base = [{ id: "x", data: { name: "a", amount: Number.NaN } }];
    const current = [
      { id: "x", data: { name: "a", amount: Number.NaN } },
      { id: "new", data: { name: "n", amount: 0 } },
    ];
    expect(diffRows(base, current, columns)).toEqual([]);
  });

  it("compares with the column's own `equals`", () => {
    const list = (...tags: string[]) => [{ id: "x", data: { tags } }];
    const same = (a: unknown, b: unknown) => String(a) === String(b);
    const tags = [{ id: "tags", equals: same }];
    expect(diffRows(list("a", "b"), list("a", "b"), tags)).toEqual([]);
    expect(diffRows(list("a", "b"), list("a"), tags)).toHaveLength(1);
    expect(diffRows(list("a"), list("a"), [{ id: "tags" }])).toHaveLength(1);
  });
});
