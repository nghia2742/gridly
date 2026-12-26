import { describe, expect, it } from "vitest";
import { cellTextReader } from "./cellText.js";
import { findMatches, matchAfter, matchIndex, replaceMatches } from "./matches.js";

const loose = { matchCase: false, wholeCell: false };
const rows = [
  { a: "One", b: 10 },
  { a: "stone", b: null },
  { a: "ONE", b: 1 },
].map((original) => ({ original }));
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
    const row = [{ original: { a: "a.b (c) [d] {e}/$1|^", b: "Đà Nẵng" } }];
    for (const query of [".", "(c)", "[d]", "{e}/", "$1", "|^", "đÀ"]) {
      expect(findMatches(row, columns, query, loose), query).toHaveLength(1);
    }
    expect(findMatches(row, columns, "a.c", loose)).toEqual([]);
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
