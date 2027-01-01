// @vitest-environment jsdom

/**
 * Which rows the grid shows, in which order, for sorts and filters. The expected values were
 * recorded from the grid while TanStack Table still built its rows.
 */

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createElement, type ComponentProps } from "react";
import { GridCore } from "../components/GridCore.js";
import type {
  GridColumnDef,
  GridColumnFiltersState,
  GridSortingState,
} from "../components/types.js";

type Row = Record<string, unknown> & { id: string };
type Props = ComponentProps<typeof GridCore<Row>>;

beforeAll(() => {
  for (const [name, size] of [
    ["clientHeight", 400],
    ["clientWidth", 800],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, name, { get: () => size, configurable: true });
  }
});

afterEach(() => cleanup());

const rowsOf = (values: Record<string, unknown[]>): Row[] => {
  const length = Math.max(...Object.values(values).map((list) => list.length));
  return Array.from({ length }, (_, index) => ({
    id: `r${index}`,
    ...Object.fromEntries(Object.entries(values).map(([key, list]) => [key, list[index]])),
  }));
};

const element = (props: Partial<Props> & { data: Row[]; columns: GridColumnDef[] }) =>
  createElement(GridCore<Row>, {
    getRowId: (row: Row) => row.id,
    height: 100_000,
    overscan: 1000,
    ...props,
  });

const shown = (container: HTMLElement): string =>
  Array.from(container.querySelectorAll("tbody tr.gridly-row"))
    .map((row) => row.querySelector("td")?.textContent ?? "")
    .join(" ");

/** The IDs shown, in order, as their numbers. The ID column comes first. */
function order(data: Row[], columns: GridColumnDef[], props: Partial<Props> = {}): string {
  const view = render(
    element({ ...props, data, columns: [{ id: "id", header: "ID" }, ...columns] }),
  );
  const result = shown(view.container).replace(/r/g, "");
  view.unmount();
  return result;
}

const asc = (id: string) => ({ id, desc: false });
const desc = (id: string) => ({ id, desc: true });

/** Both directions of one column. */
const both = (data: Row[], column: GridColumnDef) => [
  order(data, [column], { sorting: [asc(column.id)] }),
  order(data, [column], { sorting: [desc(column.id)] }),
];

const column = (id: string, extra: Partial<GridColumnDef> = {}): GridColumnDef => ({
  id,
  header: id,
  ...extra,
});

/** A small seeded generator, for many rows with many ties. */
function random(seed: number) {
  let state = seed;
  return (limit: number) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor((state / 2147483648) * limit);
  };
}

function many(count: number): Row[] {
  const next = random(7);
  const words = ["pear", "Pear", "apple", "éclair", "zoo", "", "item 2", "item 10"];
  return Array.from({ length: count }, (_, index) => ({
    id: `r${index}`,
    word: words[next(words.length)],
    amount: [next(5) - 2, next(1000) / 4, undefined, 7][next(4)],
    flag: next(2) === 0,
    day: [`2026-0${1 + next(9)}-1${next(9)}`, "", null][next(3)],
  }));
}

/** A short print of a long order. */
function digest(text: string): string {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) | 0;
  }
  return `${text.split(" ").length} rows, ${hash}, starting ${text.slice(0, 40)}`;
}

describe("sort order", () => {
  it("text without digits: by lower case, stable among equal texts", () => {
    const data = rowsOf({
      v: ["pear", "Apple", "éclair", "apple", "Zoo", "", null, undefined, "APPLE", "pear", "eel"],
    });
    expect(both(data, column("v"))).toMatchInlineSnapshot(`
      [
        "5 6 1 3 8 2 10 0 9 4 7",
        "7 4 0 9 10 2 1 3 8 5 6",
      ]
    `);
  });

  it("text with digits: numbers within it count as numbers", () => {
    const data = rowsOf({
      v: ["item 10", "item 2", "Item 1", "item 02", null, "item", "2", "10", "item 10b", undefined],
    });
    expect(both(data, column("v"))).toMatchInlineSnapshot(`
      [
        "4 5 2 1 3 0 8 6 7 9",
        "9 7 6 8 0 1 3 2 5 4",
      ]
    `);
  });

  it("text that starts with an empty first ten rows", () => {
    const data = rowsOf({ v: [...Array<string>(10).fill(""), "b2", "a10", "a9", "B1"] });
    expect(both(data, column("v"))).toMatchInlineSnapshot(`
      [
        "0 1 2 3 4 5 6 7 8 9 11 12 13 10",
        "10 13 12 11 0 1 2 3 4 5 6 7 8 9",
      ]
    `);
  });

  it("numbers", () => {
    const data = rowsOf({ v: [5, -3, 0, 5, 1e9, -0, 2.5, undefined, 5, -3] });
    expect(both(data, column("v", { editor: "number" }))).toMatchInlineSnapshot(`
      [
        "1 9 2 5 6 0 3 8 4 7",
        "7 4 0 3 8 6 2 5 1 9",
      ]
    `);
  });

  it("numbers with empty cells", () => {
    const data = rowsOf({ v: [5, null, 3, undefined, 8, null, 1, 9] });
    expect(both(data, column("v"))).toMatchInlineSnapshot(`
      [
        "1 5 6 2 0 4 7 3",
        "3 7 4 0 2 6 1 5",
      ]
    `);
    const emptied = rowsOf({ v: [5, "", 3, "", 8, -1, 1, 9] });
    expect(both(emptied, column("v"))).toMatchInlineSnapshot(`
      [
        "1 3 5 6 2 0 4 7",
        "7 4 0 2 6 5 1 3",
      ]
    `);
  });

  it("numbers mixed with what does not compare with them", () => {
    const data = rowsOf({ v: [5, "", 0, null, 3, "", -2, NaN, "abc", 7, null, 0, undefined, 4] });
    expect(both(data, column("v"))).toMatchInlineSnapshot(`
      [
        "1 3 5 7 10 6 2 11 4 13 0 9 8 12",
        "12 8 9 0 13 4 2 11 6 1 3 5 7 10",
      ]
    `);
  });

  it("booleans", () => {
    const data = rowsOf({ v: [true, false, true, undefined, false, true] });
    expect(both(data, column("v", { editor: "checkbox" }))).toMatchInlineSnapshot(`
      [
        "1 4 0 2 5 3",
        "3 0 2 5 1 4",
      ]
    `);
    const mixed = rowsOf({ v: [true, null, false, 1, 0, "true", true] });
    expect(both(mixed, column("v"))).toMatchInlineSnapshot(`
      [
        "0 1 2 6 4 3 5",
        "5 3 4 0 1 2 6",
      ]
    `);
  });

  it("Date objects", () => {
    const day = (value: number) => new Date(Date.UTC(2026, 0, value));
    const data = rowsOf({ v: [day(5), day(2), null, day(9), undefined, day(2), day(1)] });
    const columns = column("v", { cell: ({ value }) => String((value as Date)?.getTime?.()) });
    expect(both(data, columns)).toMatchInlineSnapshot(`
      [
        "2 6 1 5 0 3 4",
        "4 3 0 1 5 6 2",
      ]
    `);
  });

  it("date and datetime columns: by the stored text, empty ones first", () => {
    const data = rowsOf({
      v: ["2026-03-01", "", "2025-12-31", null, undefined, "2026-01-02", "bad", "2025-12-31"],
    });
    expect(both(data, column("v", { editor: "date" }))).toMatchInlineSnapshot(`
      [
        "1 3 2 7 5 0 6 4",
        "4 6 0 5 2 7 1 3",
      ]
    `);
    const times = rowsOf({ v: ["2026-03-01T10:00", "2026-03-01T09:59", "", "2026-02-28T23:00"] });
    expect(both(times, column("v", { editor: "datetime" }))).toMatchInlineSnapshot(`
      [
        "2 3 1 0",
        "0 1 3 2",
      ]
    `);
  });

  it("select by its values and multiselect by its labels", () => {
    const options = [
      { value: "a", label: "Zulu" },
      { value: "b", label: "Alpha" },
      { value: "c", label: "mike" },
    ];
    const select = rowsOf({ v: ["b", "a", "", "c", null, "a"] });
    expect(both(select, column("v", { editor: "select", options }))).toMatchInlineSnapshot(`
      [
        "2 4 1 5 0 3",
        "3 0 1 5 2 4",
      ]
    `);
    const multi = rowsOf({ v: [["a"], ["b", "c"], [], ["c"], null, undefined, ["b"], ["a"]] });
    expect(both(multi, column("v", { editor: "multiselect", options }))).toMatchInlineSnapshot(`
      [
        "2 4 6 1 3 0 7 5",
        "5 0 7 3 1 6 2 4",
      ]
    `);
  });

  it("mixed types, by what the first ten rows hold", () => {
    const textFirst = rowsOf({ v: ["b", 10, "a", 2, null, true, { x: 1 }, "c"] });
    expect(both(textFirst, column("v", { cell: () => "" }))).toMatchInlineSnapshot(`
      [
        "4 5 6 1 3 2 0 7",
        "7 0 2 3 1 4 5 6",
      ]
    `);
    const digitsFirst = rowsOf({ v: ["b1", 10, "a", 2, null, true, "c3", NaN, Infinity] });
    expect(both(digitsFirst, column("v", { cell: () => "" }))).toMatchInlineSnapshot(`
      [
        "4 5 7 8 2 0 6 3 1",
        "1 3 6 0 2 4 5 7 8",
      ]
    `);
    const numberFirst = rowsOf({ v: [...Array<number>(10).fill(4), "b", 10, "a", 2] });
    expect(both(numberFirst, column("v"))).toMatchInlineSnapshot(`
      [
        "13 12 10 0 1 2 3 4 5 6 7 8 9 11",
        "0 1 2 3 4 5 6 7 8 9 10 11 12 13",
      ]
    `);
  });

  it("several columns, each with its own direction", () => {
    const data = rowsOf({
      name: ["b", "a", "b", "a", "b", "a", undefined, "a", undefined],
      age: [2, 9, 1, 9, 2, undefined, 3, 1, 1],
    });
    const columns = [column("name"), column("age")];
    expect(
      [
        [asc("name"), asc("age")],
        [asc("name"), desc("age")],
        [desc("name"), asc("age")],
        [desc("age"), desc("name")],
      ].map((sorting) => order(data, columns, { sorting })),
    ).toMatchInlineSnapshot(`
      [
        "7 1 3 5 2 0 4 8 6",
        "5 1 3 7 0 4 2 6 8",
        "8 6 2 0 4 7 1 3 5",
        "5 1 3 6 0 4 8 2 7",
      ]
    `);
  });

  it("leaves out unsortable and unknown columns", () => {
    const data = rowsOf({ a: ["c", "a", "b"], b: [1, 2, 3] });
    const columns = [column("a", { sortable: false }), column("b")];
    expect(
      [[asc("a")], [asc("nope")], [asc("a"), desc("b")]].map((sorting) =>
        order(data, columns, { sorting }),
      ),
    ).toMatchInlineSnapshot(`
      [
        "0 1 2",
        "0 1 2",
        "2 1 0",
      ]
    `);
  });

  it("reads a dotted field as a path", () => {
    const data = rowsOf({ v: [{ n: 3 }, { n: 1 }, { n: 2 }] });
    const nested = column("n", { accessorKey: "v.n" as never });
    expect(both(data, nested)).toMatchInlineSnapshot(`
      [
        "1 2 0",
        "0 2 1",
      ]
    `);
  });

  it("sorts a hidden column too", () => {
    const data = rowsOf({ a: [3, 1, 2] });
    expect(
      order(data, [column("a")], { sorting: [asc("a")], columnVisibility: { a: false } }),
    ).toMatchInlineSnapshot(`"1 2 0"`);
  });

  it("many rows with many ties", () => {
    const data = many(400);
    const columns = [
      column("word"),
      column("amount", { editor: "number" }),
      column("flag"),
      column("day", { editor: "date" }),
    ];
    expect(
      [
        [asc("word")],
        [desc("word")],
        [asc("amount")],
        [desc("amount")],
        [desc("day")],
        [asc("flag"), desc("word"), asc("amount")],
        [desc("flag"), asc("day"), desc("amount"), asc("word")],
      ].map((sorting) => digest(order(data, columns, { sorting }))),
    ).toMatchInlineSnapshot(`
      [
        "400 rows, -836904886, starting 14 18 43 51 62 66 80 83 91 99 101 106 11",
        "400 rows, 827249744, starting 0 6 10 20 21 31 50 52 56 61 68 76 84 85 ",
        "400 rows, 1625118918, starting 8 25 41 49 52 60 101 118 131 149 161 172",
        "400 rows, 1444100970, starting 4 27 30 37 39 43 44 46 54 56 62 64 66 68",
        "400 rows, 1363050516, starting 94 200 44 385 190 370 176 260 26 59 265 ",
        "400 rows, -1261570836, starting 52 194 50 349 21 148 0 6 10 61 85 96 98 ",
        "400 rows, 928817490, starting 43 62 331 221 351 4 214 271 276 308 178 ",
      ]
    `);
  });

  it("keeps the order of the data with manualSorting", () => {
    const data = rowsOf({ a: [3, 1, 2] });
    expect(
      order(data, [column("a")], { sorting: [asc("a")], manualSorting: true }),
    ).toMatchInlineSnapshot(`"0 1 2"`);
  });
});

describe("sort order after the data or the sort changes", () => {
  it("follows new values, rows and sorts", () => {
    const columns = [column("id"), column("name"), column("qty", { editor: "number" })];
    let data = many(60).map((row, index) => ({
      id: row.id,
      name: row["word"],
      qty: index % 7,
    })) as Row[];
    const seen: string[] = [];
    const view = render(element({ data, columns, sorting: [asc("name"), desc("qty")] }));
    const look = (next: Row[], sorting: GridSortingState = [asc("name"), desc("qty")]) => {
      data = next;
      view.rerender(element({ data, columns, sorting }));
      seen.push(digest(shown(view.container).replace(/r/g, "")));
    };
    const set = (at: number[], values: Record<string, unknown>) =>
      data.map((row, index) => (at.includes(index) ? { ...row, ...values } : row));
    look(data);
    look(set([3], { qty: 99 }));
    look(set([5, 17, 40], { name: "aaa" }));
    look(set([0], { name: "item 3" }));
    look(set([20], { name: undefined, qty: "" }));
    look([...data, { id: "r60", name: "mango", qty: 1 }]);
    look(data.filter((_, index) => index !== 10));
    look(data, [desc("qty")]);
    look(set([8], { qty: -5 }), [desc("qty")]);
    look(data, []);
    expect(seen).toMatchInlineSnapshot(`
      [
        "60 rows, 1507199754, starting 18 51 43 14 19 40 11 16 28 5 12 39 8 57 ",
        "60 rows, 177316676, starting 18 51 43 14 19 40 11 16 28 5 12 39 8 57 ",
        "60 rows, 2078838716, starting 18 51 43 14 5 40 17 19 11 16 28 12 39 8 ",
        "60 rows, 936236508, starting 18 51 43 14 5 40 17 19 11 16 28 12 39 8 ",
        "60 rows, -1708355202, starting 18 51 43 14 5 40 17 19 11 16 28 12 39 8 ",
        "61 rows, 1858267946, starting 18 51 43 14 5 40 17 19 11 16 28 12 39 8 ",
        "60 rows, -2132395851, starting 18 51 43 14 5 40 17 19 11 16 28 12 39 8 ",
        "60 rows, -407320679, starting 3 6 13 27 34 41 48 55 5 12 19 26 33 40 4",
        "60 rows, 734491737, starting 3 6 13 27 34 41 48 55 5 12 19 26 33 40 4",
        "60 rows, -1771132433, starting 0 1 2 3 4 5 6 7 8 9 11 12 13 14 15 16 17",
      ]
    `);
  });
});

const filtered = (
  data: Row[],
  columns: GridColumnDef[],
  columnFilters: GridColumnFiltersState,
  props: Partial<Props> = {},
) => order(data, columns, { ...props, columnFilters });

describe("filters", () => {
  const data = rowsOf({
    name: ["Anna", "bob", "ANNIKA", "", null, undefined, "Joanna", "item 20"],
    qty: [20, 5, null, "20", 120, undefined, "", -20],
    tags: [["a"], ["b", "a"], [], ["c"], null, ["b"], undefined, "a,b"],
    day: ["2026-01-05", "2026-02-01T10:00", "", null, "2025-12-31", "x", undefined, "2026-01-05"],
    done: [true, false, true, false, null, undefined, true, "yes"],
    pick: ["x", "y", "x", "", null, "z", "y", "x"],
  });
  const options = [
    { value: "x", label: "Xylophone" },
    { value: "y", label: "Yarn" },
    { value: "z", label: "Zebra" },
  ];
  const columns = [
    column("name"),
    column("qty", { editor: "number" }),
    column("tags", { editor: "multiselect", options: ["a", "b", "c"] }),
    column("day", { editor: "date" }),
    column("done", { editor: "checkbox" }),
    column("pick", { editor: "select", options }),
  ];
  const run = (cases: [string, unknown][], extra: Partial<Props> = {}) =>
    cases.map(
      ([id, value]) =>
        `${id} ${JSON.stringify(value)}: ${filtered(data, columns, [{ id, value }], extra)}`,
    );

  it("typed text", () => {
    expect(
      run([
        ["name", "ann"],
        ["name", "20"],
        ["name", ""],
        ["qty", "20"],
        ["qty", "2"],
        ["tags", "a"],
        ["tags", "b,a"],
        ["day", "2026-01"],
        ["done", "tru"],
        ["pick", "ylo"],
        ["pick", "y"],
      ]),
    ).toMatchInlineSnapshot(`
      [
        "name "ann": 0 2 6",
        "name "20": 7",
        "name "": 0 1 2 3 6 7",
        "qty "20": 0 3 4 7",
        "qty "2": 0 3 4 7",
        "tags "a": 0 1 7",
        "tags "b,a": 1",
        "day "2026-01": 0 7",
        "done "tru": 0 2 6",
        "pick "ylo": 0 2 7",
        "pick "y": 0 1 2 6 7",
      ]
    `);
  });

  it("conditions", () => {
    expect(
      run([
        ["name", { operator: "contains", value: "NN" }],
        ["name", { operator: "notContains", value: "nn" }],
        ["name", { operator: "startsWith", value: "an" }],
        ["name", { operator: "equals", value: "anna" }],
        ["name", { operator: "notEquals", value: "anna" }],
        ["qty", { operator: "equals", value: 20 }],
        ["qty", { operator: "greaterThan", value: 5 }],
        ["qty", { operator: "greaterThanOrEqual", value: 5 }],
        ["qty", { operator: "lessThan", value: 5 }],
        ["qty", { operator: "lessThanOrEqual", value: 5 }],
        ["qty", { operator: "between", from: 0, to: 20 }],
        ["day", { operator: "before", value: "2026-01-05" }],
        ["day", { operator: "after", value: "2026-01-05" }],
        ["day", { operator: "equals", value: "2026-02-01" }],
        ["day", { operator: "between", from: "2026-01-01", to: null }],
        ["tags", { operator: "anyOf", values: ["a", "c"] }],
        ["tags", { operator: "anyOf", values: [null] }],
        ["pick", { operator: "anyOf", values: ["y", "z"] }],
        ["done", { operator: "anyOf", values: [true] }],
        ["name", { operator: "empty" }],
        ["name", { operator: "notEmpty" }],
        ["tags", { operator: "empty" }],
      ]),
    ).toMatchInlineSnapshot(`
      [
        "name {"operator":"contains","value":"NN"}: 0 2 6",
        "name {"operator":"notContains","value":"nn"}: 1 3 4 5 7",
        "name {"operator":"startsWith","value":"an"}: 0 2",
        "name {"operator":"equals","value":"anna"}: 0",
        "name {"operator":"notEquals","value":"anna"}: 1 2 3 4 5 6 7",
        "qty {"operator":"equals","value":20}: 0 3",
        "qty {"operator":"greaterThan","value":5}: 0 3 4",
        "qty {"operator":"greaterThanOrEqual","value":5}: 0 1 3 4",
        "qty {"operator":"lessThan","value":5}: 7",
        "qty {"operator":"lessThanOrEqual","value":5}: 1 7",
        "qty {"operator":"between","from":0,"to":20}: 0 1 3",
        "day {"operator":"before","value":"2026-01-05"}: 4",
        "day {"operator":"after","value":"2026-01-05"}: 1",
        "day {"operator":"equals","value":"2026-02-01"}: 1",
        "day {"operator":"between","from":"2026-01-01","to":null}: 0 1 7",
        "tags {"operator":"anyOf","values":["a","c"]}: 0 1 3",
        "tags {"operator":"anyOf","values":[null]}: 2 4 6",
        "pick {"operator":"anyOf","values":["y","z"]}: 1 5 6",
        "done {"operator":"anyOf","values":[true]}: 0 2 6",
        "name {"operator":"empty"}: 3 4 5",
        "name {"operator":"notEmpty"}: 0 1 2 6 7",
        "tags {"operator":"empty"}: 2 4 6",
      ]
    `);
  });

  it("other values, read by what the column holds", () => {
    expect(
      run([
        ["name", 20],
        ["done", true],
        ["done", false],
        ["tags", ["b"]],
        ["qty", [0, 30]],
        ["qty", ["30", null]],
        ["name", null],
        ["name", { operator: "nothing" }],
        ["name", undefined],
      ]),
    ).toMatchInlineSnapshot(`
      [
        "name 20: 7",
        "done true: 0 2 6",
        "done false: 1 3",
        "tags ["b"]: 1 5 7",
        "qty [0,30]: 0 1",
        "qty ["30",null]: 4",
        "name null: ",
        "name {"operator":"nothing"}: ",
        "name undefined: ",
      ]
    `);
  });

  it("several filters, unknown columns, manualFiltering and sorting on top", () => {
    const filters = [
      { id: "name", value: "a" },
      { id: "qty", value: { operator: "greaterThan", value: 0 } },
    ];
    expect([
      filtered(data, columns, filters),
      filtered(data, columns, [{ id: "nope", value: "a" }]),
      filtered(data, columns, filters, { manualFiltering: true }),
      filtered(data, columns, filters, { sorting: [desc("qty")] }),
      filtered(data, columns, [
        { id: "name", value: "a" },
        { id: "name", value: "bob" },
      ]),
    ]).toMatchInlineSnapshot(`
      [
        "0",
        "0 1 2 3 4 5 6 7",
        "0 1 2 3 4 5 6 7",
        "0",
        "1",
      ]
    `);
  });

  it("follows new values", () => {
    const rows = rowsOf({ name: ["a", "b", "ab", "c"] });
    const columns = [column("id"), column("name")];
    const columnFilters = [{ id: "name", value: "a" }];
    const view = render(element({ data: rows, columns, columnFilters }));
    const seen = [shown(view.container)];
    const next = rows.map((row) => (row.id === "r1" ? { ...row, name: "ba" } : row));
    view.rerender(element({ data: next, columns, columnFilters }));
    seen.push(shown(view.container));
    const gone = next.map((row) => (row.id === "r0" ? { ...row, name: "z" } : row));
    view.rerender(element({ data: gone, columns, columnFilters }));
    seen.push(shown(view.container));
    expect(seen).toMatchInlineSnapshot(`
      [
        "r0 r2",
        "r0 r1 r2",
        "r1 r2",
      ]
    `);
  });
});
