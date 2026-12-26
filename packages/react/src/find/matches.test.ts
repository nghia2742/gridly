import { describe, expect, it } from "vitest";
import type { GridColumnMeta } from "../components/types.js";
import { cellTextReader, shownTextReader } from "./cellText.js";
import { findMatches, isNarrower, matchAfter, matchIndex, replaceMatches } from "./matches.js";

const loose = { matchCase: false, wholeCell: false };
const view = (list: unknown[]) => ({
  count: list.length,
  rowAt: (position: number) => list[position],
});
const rows = view([
  { a: "One", b: 10 },
  { a: "stone", b: null },
  { a: "ONE", b: 1 },
]);
const columns = ["a", "b"].map((id) => ({ field: id, toText: cellTextReader({ id }) }));

describe("findMatches", () => {
  it("searches row by row, with match case and whole cell", () => {
    expect(findMatches(rows, columns, "one", loose)).toEqual([0, 2, 4]);
    expect(findMatches(rows, columns, "one", { ...loose, matchCase: true })).toEqual([2]);
    expect(findMatches(rows, columns, "one", { ...loose, wholeCell: true })).toEqual([0, 4]);
    expect(findMatches(rows, columns, "1", loose)).toEqual([1, 5]);
    expect(findMatches(rows, columns, "", loose)).toEqual([]);
  });

  it("takes special characters literally, and letters outside ASCII without case", () => {
    const row = view([{ a: "a.b (c) [d] {e}/$1|^", b: "Đà Nẵng" }]);
    for (const query of [".", "(c)", "[d]", "{e}/", "$1", "|^", "đÀ"]) {
      expect(findMatches(row, columns, query, loose), query).toHaveLength(1);
    }
    expect(findMatches(row, columns, "a.c", loose)).toEqual([]);
  });
});

describe("the text a cell shows", () => {
  const find = (column: GridColumnMeta, value: unknown, query: string) =>
    findMatches(
      view([{ v: value }]),
      [{ field: "v", toText: cellTextReader(column), shown: shownTextReader(column) }],
      query,
      loose,
    ).length === 1;

  it("is found, as is the raw text", () => {
    const percent: GridColumnMeta = { id: "v", format: { style: "percent" } };
    const dollar: GridColumnMeta = { id: "v", format: { style: "currency", currency: "USD" } };
    const euro: GridColumnMeta = {
      id: "v",
      editor: "number",
      format: { style: "currency", currency: "EUR" },
      locale: "fr-FR",
    };
    for (const query of ["45%", "0.45"]) expect(find(percent, 0.45, query), query).toBe(true);
    for (const query of ["1,200", "1200", "$1,2"]) expect(find(dollar, 1200, query)).toBe(true);
    // The space between the thousands is one that does not break.
    for (const query of ["1 200,50 €", "1200,5"]) expect(find(euro, 1200.5, query)).toBe(true);
    expect(find(dollar, 1200, "1.200")).toBe(false);
    const date: GridColumnMeta = { id: "v", editor: "date" };
    for (const query of ["feb 1", "2026-02"]) expect(find(date, "2026-02-01", query)).toBe(true);
    expect(find({ id: "v", editor: "datetime" }, "2026-02-01T18:05", "6:05 pm")).toBe(true);
    expect(find({ id: "v", editor: "longtext" }, "one\ntwo", "one two")).toBe(true);
    const tags: GridColumnMeta = { id: "v", editor: "multiselect", options: ["a", "b"] };
    expect(find(tags, ["a", "b"], "a, b")).toBe(true);
  });

  it("is not known with a renderer of the consumer, and a checkbox has none", () => {
    const own = { id: "v", format: { style: "percent" }, cell: () => null } as GridColumnMeta;
    expect(find(own, 0.45, "45%")).toBe(false);
    expect(find(own, 0.45, "0.45")).toBe(true);
    expect(find({ id: "v", editor: "checkbox" }, false, "a")).toBe(false);
  });

  it("is only looked for among the last matches while a query grows", () => {
    expect(isNarrower("on", "one", loose)).toBe(true);
    expect(isNarrower("one", "on", loose)).toBe(false);
    expect(isNarrower("", "o", loose)).toBe(false);
    expect(isNarrower("on", "one", { ...loose, wholeCell: true })).toBe(false);
    const all = findMatches(rows, columns, "on", loose);
    expect(findMatches(rows, columns, "one", loose, all)).toEqual([0, 2, 4]);
    expect(findMatches(rows, columns, "one", loose, [2])).toEqual([2]);
  });
});

describe("moving between matches", () => {
  it("goes round at both ends", () => {
    const matches = [2, 5, 9];
    expect(matchAfter(matches, 5, "here")).toBe(5);
    expect(matchAfter(matches, 5, "next")).toBe(9);
    expect(matchAfter(matches, 9, "next")).toBe(2);
    expect(matchAfter(matches, 5, "previous")).toBe(2);
    expect(matchAfter(matches, 2, "previous")).toBe(9);
    expect(matchAfter(matches, -1, "next")).toBe(2);
    expect(matchAfter([], 3, "next")).toBeUndefined();
    expect([matchIndex(matches, 9), matchIndex(matches, 6)]).toEqual([2, -1]);
  });
});

describe("replaceMatches", () => {
  it("replaces every match and takes the replacement literally", () => {
    expect(replaceMatches("aXbx", "x", "$&", loose)).toBe("a$&b$&");
    expect(replaceMatches("aXbx", "x", "", { ...loose, matchCase: true })).toBe("aXb");
    expect(replaceMatches("xx", "x", "y", { ...loose, wholeCell: true })).toBe("xx");
  });
});

describe("cellTextReader", () => {
  it("reads the label of a select option, and the value of anything else", () => {
    const read = cellTextReader({
      id: "s",
      editor: "select",
      options: [{ value: "wip", label: "In progress" }],
    });
    expect([read("wip"), read("gone"), read(null)]).toEqual(["In progress", "gone", ""]);
    const plain = cellTextReader({ id: "p" });
    expect([plain(false), plain(1.5), plain({}), plain(undefined)]).toEqual([
      "false",
      "1.5",
      "",
      "",
    ]);
  });
});
