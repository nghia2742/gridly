import { describe, expect, it } from "vitest";
import type { GridColumnMeta } from "../components/types.js";
import { recordEdit, rowIndexOf } from "../data/rowIndex.js";
import { findMatches, updateMatches } from "../find/matches.js";
import { createRowModel, type RowModelInput } from "./model.js";
import { compareAlphanumeric } from "./sort.js";
import { viewIds } from "./view.js";

/** A repeatable stream of numbers from 0 up to, not including, `limit`. */
function numbers(seed: number) {
  let state = seed;
  return (limit: number) => {
    state = (state * 48271) % 2147483647;
    return state % limit;
  };
}

type Row = { id: string; name: unknown; qty: unknown };
const getRowId = (row: Row) => row.id;
const columns: GridColumnMeta[] = [{ id: "name" }, { id: "qty", editor: "number" }];
const NAMES = ["item 2", "item 10", "Item 2", "apple", "", "x1y", "x01y", undefined, null];
const QTY = [0, -0, 1, 2, 10, null, undefined];

const view = (list: unknown[]) => ({ count: list.length, rowAt: (at: number) => list[at] });

describe("the row model after edits", () => {
  const cases = [
    { sorting: [{ id: "name", desc: false }], columnFilters: [] },
    { sorting: [{ id: "qty", desc: true }], columnFilters: [] },
    { sorting: [], columnFilters: [{ id: "name", value: "item" }] },
    {
      sorting: [
        { id: "qty", desc: false },
        { id: "name", desc: true },
      ],
      columnFilters: [{ id: "name", value: "1" }],
    },
  ];

  it.each(cases)("gives the rows that working everything out gives", (state) => {
    // Without `0` next to `null`, which have no order of their own, rows move one by one.
    for (const [seed, quantities] of [
      [1, QTY],
      [2, [1, 2, 3, 10, undefined]],
      [3, [5, 7, 9]],
    ] as const) {
      const random = numbers(seed);
      const row = (n: number): Row => ({
        id: `r${n}`,
        name: NAMES[random(NAMES.length)],
        qty: quantities[random(quantities.length)],
      });
      let data = Array.from({ length: 60 }, (_, n) => row(n));
      const model = createRowModel<Row>();
      const input = (rows: Row[]): RowModelInput<Row> => ({
        index: rowIndexOf(rows, getRowId),
        columns,
        ...state,
        manualSorting: false,
        manualFiltering: false,
        rowOrder: undefined,
        heldIds: [],
        page: null,
      });
      for (let step = 0; step < 200; step += 1) {
        const incremental = viewIds(model(input(data)).all);
        const fresh = viewIds(createRowModel<Row>()(input([...data])).all);
        expect(incremental, `seed ${seed}, step ${step}`).toEqual(fresh);
        const next = data.slice();
        const touched = [...new Set([random(60), random(60)])].slice(0, 1 + random(2));
        for (const at of touched) next[at] = { ...row(at), id: data[at]!.id };
        recordEdit(rowIndexOf(data, getRowId), next, touched);
        data = next;
      }
    }
  });

  it("keeps the order array when an edit leaves the sorted values alone", () => {
    const data: Row[] = [
      { id: "a", name: "b", qty: 1 },
      { id: "b", name: "a", qty: 2 },
    ];
    const model = createRowModel<Row>();
    const run = (rows: Row[]) =>
      model({
        index: rowIndexOf(rows, getRowId),
        columns,
        sorting: [{ id: "name", desc: false }],
        columnFilters: [],
        manualSorting: false,
        manualFiltering: false,
        rowOrder: undefined,
        heldIds: [],
        page: null,
      }).all;
    const before = run(data).order;
    const next = [{ ...data[0]!, qty: 3 }, data[1]!];
    recordEdit(rowIndexOf(data, getRowId), next, [0]);
    expect(run(next).order).toBe(before);
  });
});

describe("compareAlphanumeric", () => {
  it("orders runs of digits as numbers and the rest as text", () => {
    const sorted = ["", "a", "a2", "a02b", "a10", "a123456789012345678", "a99999999999999999999"];
    expect([...sorted].reverse().sort(compareAlphanumeric)).toEqual(sorted);
    expect(compareAlphanumeric("a2", "a02")).toBe(0);
    expect(compareAlphanumeric("ab1", "a1")).toBeGreaterThan(0);
    expect(compareAlphanumeric("1", "a")).toBeGreaterThan(0);
  });
});

describe("updateMatches", () => {
  it("gives what searching every row again gives", () => {
    const options = { matchCase: false, wholeCell: false };
    const searched = ["a", "b"].map((field) => ({ field, toText: (value: unknown) => `${value}` }));
    const random = numbers(7);
    const row = () => ({ a: random(4), b: random(4) });
    const rows = Array.from({ length: 30 }, row);
    let matches = findMatches(view(rows), searched, "1", options);
    for (let step = 0; step < 100; step += 1) {
      const touched = [...new Set([random(30), random(30)])];
      for (const at of touched) rows[at] = row();
      matches = updateMatches(matches, view(rows), searched, "1", options, touched);
      expect(matches).toEqual(findMatches(view(rows), searched, "1", options));
    }
  });
});
