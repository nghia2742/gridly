import { describe, expect, it } from "vitest";
import type { GridColumnMeta } from "../components/types.js";
import { defaultLabels } from "../labels.js";
import { checkedChoices, filterChoices } from "./choices.js";
import { conditionTest, isFilterCondition, withFilter } from "./condition.js";
import { draftOf, FILTER_OPERATORS, valueOf } from "./draft.js";
import { filterKind } from "./filterKind.js";
import type { GridFilterCondition } from "./types.js";

const kept = (condition: GridFilterCondition, cells: unknown[], column?: GridColumnMeta) =>
  cells.filter(conditionTest(condition, column));

describe("conditionTest", () => {
  it("compares text without case, and lets empty cells pass a negative condition", () => {
    const cells = ["Anna", "Hanna", "Bo", "", null];
    expect(kept({ operator: "contains", value: "an" }, cells)).toEqual(["Anna", "Hanna"]);
    expect(kept({ operator: "notContains", value: "an" }, cells)).toEqual(["Bo", "", null]);
    expect(kept({ operator: "startsWith", value: "AN" }, cells)).toEqual(["Anna"]);
    expect(kept({ operator: "equals", value: "anna" }, cells)).toEqual(["Anna"]);
    expect(kept({ operator: "notEquals", value: "anna" }, cells)).toEqual([
      "Hanna",
      "Bo",
      "",
      null,
    ]);
  });

  it("compares numbers, also kept as text, and never matches what is not one", () => {
    const cells = [1, 5, "7", 10, "abc", "", null, undefined, true];
    expect(kept({ operator: "equals", value: 7 }, cells)).toEqual(["7"]);
    expect(kept({ operator: "notEquals", value: 5 }, cells)).toHaveLength(8);
    expect(kept({ operator: "greaterThan", value: 5 }, cells)).toEqual(["7", 10]);
    expect(kept({ operator: "greaterThanOrEqual", value: 5 }, cells)).toEqual([5, "7", 10]);
    expect(kept({ operator: "lessThan", value: 5 }, cells)).toEqual([1]);
    expect(kept({ operator: "lessThanOrEqual", value: 5 }, cells)).toEqual([1, 5]);
    expect(kept({ operator: "between", from: 5, to: 7 }, cells)).toEqual([5, "7"]);
    expect(kept({ operator: "between", from: null, to: 5 }, cells)).toEqual([1, 5]);
    expect(kept({ operator: "between", from: 7, to: null }, cells)).toEqual(["7", 10]);
    expect(kept({ operator: "between", from: null, to: null }, cells)).toEqual(cells);
  });

  it("compares dates by day", () => {
    const cells = ["2026-01-31", "2026-02-01", "2026-02-02T08:00:00Z", "soon", "", null];
    expect(kept({ operator: "before", value: "2026-02-01" }, cells)).toEqual(["2026-01-31"]);
    expect(kept({ operator: "after", value: "2026-02-01" }, cells)).toEqual([
      "2026-02-02T08:00:00Z",
    ]);
    expect(kept({ operator: "between", from: "2026-02-01", to: "2026-02-02" }, cells)).toEqual([
      "2026-02-01",
      "2026-02-02T08:00:00Z",
    ]);
    expect(kept({ operator: "equals", value: "2026-02-01" }, cells)).toEqual(["2026-02-01"]);
  });

  it("takes a day as every time on it in a column of dates, and as text elsewhere", () => {
    const cells = ["2026-01-02T10:00", "2026-01-02", "2026-01-03T10:00", ""];
    const on = { operator: "equals", value: "2026-01-02" } as const;
    const notOn = { operator: "notEquals", value: "2026-01-02" } as const;
    for (const column of [
      { id: "d", editor: "datetime" },
      { id: "d", editor: "date" },
      { id: "d", filterKind: "date" },
    ] satisfies GridColumnMeta[]) {
      expect(kept(on, cells, column)).toEqual(["2026-01-02T10:00", "2026-01-02"]);
      expect(kept(notOn, cells, column)).toEqual(["2026-01-03T10:00", ""]);
    }
    expect(
      kept({ operator: "equals", value: "2026-01-02T10:00" }, cells, {
        id: "d",
        editor: "datetime",
      }),
    ).toEqual(["2026-01-02T10:00"]);
    expect(kept(on, cells, { id: "d" })).toEqual(["2026-01-02"]);
    expect(kept(notOn, cells, { id: "d" })).toHaveLength(3);
  });

  it("searches the labels of a select and a multiselect as well as the values", () => {
    const options = [{ value: "wip", label: "In progress" }, "open"];
    const one: GridColumnMeta = { id: "s", editor: "select", options };
    const many: GridColumnMeta = { id: "s", editor: "multiselect", options };
    const cells = ["wip", "open", null];
    const lists = [["wip", "open"], ["open"], []];
    for (const value of ["wi", "progress"]) {
      expect(kept({ operator: "contains", value }, cells, one)).toEqual(["wip"]);
      expect(kept({ operator: "notContains", value }, cells, one)).toEqual(["open", null]);
      expect(kept({ operator: "contains", value }, lists, many)).toEqual([["wip", "open"]]);
    }
    expect(kept({ operator: "startsWith", value: "in" }, cells, one)).toEqual(["wip"]);
    expect(kept({ operator: "equals", value: "in progress" }, cells, one)).toEqual(["wip"]);
    expect(kept({ operator: "notEquals", value: "wip" }, cells, one)).toEqual(["open", null]);
    expect(kept({ operator: "equals", value: "In progress, open" }, lists, many)).toHaveLength(1);
  });

  it("keeps listed values by type, and null for empty cells", () => {
    const cells = [true, false, null, "", "true", 1, ["a", "b"], []];
    expect(kept({ operator: "anyOf", values: [true] }, cells)).toEqual([true]);
    expect(kept({ operator: "anyOf", values: [null, 1] }, cells)).toEqual([null, "", 1, []]);
    expect(kept({ operator: "anyOf", values: ["b"] }, cells)).toEqual([["a", "b"]]);
    expect(kept({ operator: "anyOf", values: [] }, cells)).toEqual(cells);
  });

  it("finds empty and filled cells; 0 and false are filled", () => {
    const cells = [null, undefined, "", [], 0, false, " "];
    expect(kept({ operator: "empty" }, cells)).toEqual([null, undefined, "", []]);
    expect(kept({ operator: "notEmpty" }, cells)).toEqual([0, false, " "]);
  });
});

describe("filter state", () => {
  it("tells conditions from other values", () => {
    expect(isFilterCondition({ operator: "empty" })).toBe(true);
    for (const value of ["text", [1, 2], null, {}, { operator: "toString" }, { operator: 1 }]) {
      expect(isFilterCondition(value)).toBe(false);
    }
  });

  it("adds, replaces in place and removes one column's filter", () => {
    const filters = withFilter(withFilter([], "a", "x"), "b", "y");
    expect(withFilter(filters, "a", "z")).toEqual([
      { id: "a", value: "z" },
      { id: "b", value: "y" },
    ]);
    expect(withFilter(filters, "a", undefined)).toEqual([{ id: "b", value: "y" }]);
    expect(withFilter(filters, "a", "")).toEqual([{ id: "b", value: "y" }]);
  });
});

describe("filterKind", () => {
  it("takes the stated kind, then the editor, then a sample value", () => {
    expect(filterKind({ id: "a", filterKind: "date", editor: "number" }, 1)).toBe("date");
    expect(filterKind({ id: "a", editor: "select" }, "x")).toBe("choice");
    expect(filterKind({ id: "a", editor: "checkbox" }, undefined)).toBe("choice");
    expect(filterKind({ id: "a", editor: "date" as never }, "2026-01-01")).toBe("date");
    expect(filterKind({ id: "a", editor: "text" }, 5)).toBe("text");
    expect(filterKind({ id: "a" }, 5)).toBe("number");
    expect(filterKind({ id: "a" }, true)).toBe("choice");
    expect(filterKind({ id: "a" }, "2026-01-01")).toBe("text");
    expect(filterKind({ id: "a" }, undefined)).toBe("text");
  });
});

describe("filterChoices", () => {
  it("lists options in their order, then other values, then empty", () => {
    const column = {
      id: "s",
      editor: "select" as const,
      options: ["b", { value: "a", label: "First" }],
    };
    const rows = [{ s: "a" }, { s: "old 10" }, { s: "old 9" }, { s: "old 9" }, { s: null }];
    expect(filterChoices(column, rows, defaultLabels)).toEqual([
      { value: "b", label: "b" },
      { value: "a", label: "First" },
      { value: "old 9", label: "old 9" },
      { value: "old 10", label: "old 10" },
      { value: null, label: "(Empty)" },
    ]);
  });

  it("lists both states of a checkbox, and checks what a plain string matches", () => {
    const choices = filterChoices({ id: "c", editor: "checkbox" }, [], defaultLabels);
    expect(choices.map(({ label }) => label)).toEqual(["Checked", "Unchecked"]);
    expect(checkedChoices("tru", choices)).toEqual([true]);
    expect(checkedChoices({ operator: "anyOf", values: [false] }, choices)).toEqual([false]);
    expect(checkedChoices(undefined, choices)).toEqual([]);
    expect(checkedChoices("prog", [{ value: "wip", label: "In progress" }])).toEqual(["wip"]);
  });
});

describe("filter fields", () => {
  it("writes a plain string for contains and nothing until a value is complete", () => {
    expect(valueOf("text", { operator: "contains", first: "a", second: "" })).toBe("a");
    expect(valueOf("text", { operator: "equals", first: "", second: "" })).toBeUndefined();
    expect(valueOf("number", { operator: "equals", first: "-", second: "" })).toBeUndefined();
    expect(valueOf("number", { operator: "between", first: "1", second: "" })).toEqual({
      operator: "between",
      from: 1,
      to: null,
    });
  });

  it("reads and shows a number as its column does", () => {
    const percent = { format: { style: "percent" } } as const;
    const euro = { format: { style: "currency", currency: "EUR" }, locale: "de-DE" } as const;
    const typed = (first: string, column: Parameters<typeof valueOf>[2]) =>
      valueOf("number", { operator: "equals", first, second: "" }, column);
    for (const text of ["45%", "45"]) {
      expect(typed(text, percent)).toEqual({ operator: "equals", value: 0.45 });
    }
    expect(typed("1200,5", euro)).toEqual({ operator: "equals", value: 1200.5 });
    expect(typed("1.200", euro)).toEqual({ operator: "equals", value: 1200 });
    expect(typed("1200.5", euro)).toBeUndefined();
    expect(draftOf("number", { operator: "equals", value: 0.45 }, percent).first).toBe("45%");
    const between = { operator: "between", from: 1200.5, to: null };
    expect(draftOf("number", between, euro)).toEqual({
      operator: "between",
      first: "1200,5",
      second: "",
    });
    expect(valueOf("number", draftOf("number", between, euro), euro)).toEqual(between);
  });

  it("shows again every value it writes, also after JSON", () => {
    for (const kind of ["text", "number", "date"] as const) {
      const [first, second] = kind === "date" ? ["2026-01-01", "2026-02-01"] : ["1", "2"];
      for (const operator of FILTER_OPERATORS[kind]) {
        const value = valueOf(kind, { operator, first, second });
        const stored = JSON.parse(JSON.stringify(value)) as unknown;
        expect(stored).toEqual(value);
        expect(valueOf(kind, draftOf(kind, stored))).toEqual(value);
      }
    }
  });
});
