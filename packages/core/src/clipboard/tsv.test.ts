import { describe, it, expect } from "vitest";
import { parseTsv, serializeTsv } from "./tsv.js";

describe("parseTsv", () => {
  it("parses simple rectangular TSV", () => {
    expect(parseTsv("a\tb\nc\td")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("normalizes CRLF and lone CR row separators", () => {
    expect(parseTsv("a\tb\r\nc\td")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
    expect(parseTsv("a\tb\rc\td")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("preserves empty cells between tabs", () => {
    expect(parseTsv("a\t\tb")).toEqual([["a", "", "b"]]);
    expect(parseTsv("\t")).toEqual([["", ""]]);
  });

  it("handles trailing newline without an extra empty row", () => {
    expect(parseTsv("a\n")).toEqual([["a"]]);
    expect(parseTsv("a\nb\n")).toEqual([["a"], ["b"]]);
  });

  it("keeps further empty lines as rows with one empty field", () => {
    expect(parseTsv("a\n\n")).toEqual([["a"], [""]]);
    expect(parseTsv("\n")).toEqual([[""]]);
  });

  it("empty text yields zero rows", () => {
    expect(parseTsv("")).toEqual([]);
  });

  it("parses quoted fields with literal tabs and newlines", () => {
    expect(parseTsv('"a\tb"')).toEqual([["a\tb"]]);
    expect(parseTsv('"a\nb"')).toEqual([["a\nb"]]);
  });

  it("parses doubled quotes inside quoted fields", () => {
    expect(parseTsv('"a""b"')).toEqual([['a"b']]);
  });

  it("treats mid-field quotes as literal", () => {
    expect(parseTsv('a"b')).toEqual([['a"b']]);
  });

  it("appends characters after the closing quote until the separator", () => {
    expect(parseTsv('"a"x')).toEqual([["ax"]]);
  });

  it("unterminated quote consumes the rest deterministically", () => {
    expect(parseTsv('"abc')).toEqual([["abc"]]);
    expect(parseTsv('"a\tb')).toEqual([["a\tb"]]);
  });

  it("mixed rows stay ragged without error", () => {
    expect(parseTsv("a\tb\tc\nd")).toEqual([["a", "b", "c"], ["d"]]);
  });
});

describe("serializeTsv", () => {
  it("serializes plain rectangular data without quoting", () => {
    expect(
      serializeTsv([
        ["a", "b"],
        ["c", "d"],
      ]),
    ).toBe("a\tb\nc\td");
  });

  it("quotes fields containing tabs, newlines or quotes", () => {
    expect(serializeTsv([["a\tb"]])).toBe('"a\tb"');
    expect(serializeTsv([['a"b']])).toBe('"a""b"');
    expect(serializeTsv([["a\nb"]])).toBe('"a\nb"');
  });

  it("quotes fields with leading or trailing whitespace", () => {
    expect(serializeTsv([[" x "]])).toBe('" x "');
    expect(serializeTsv([["x "]])).toBe('"x "');
  });

  it("serializes without trailing newline", () => {
    expect(serializeTsv([["a"]])).toBe("a");
  });

  it("handles empty cells and empty rows", () => {
    expect(serializeTsv([["a", "", "b"]])).toBe("a\t\tb");
    expect(serializeTsv([[""]])).toBe("");
  });
});

describe("round-trips", () => {
  it("round-trips plain cells", () => {
    const doc = [
      ["a", "b"],
      ["c", "d"],
    ];
    expect(parseTsv(serializeTsv(doc))).toEqual(doc);
  });

  it("round-trips quoted cells with special characters", () => {
    const doc = [['he said "hi"', "tab\there", "line\nbreak", " padded "]];
    expect(parseTsv(serializeTsv(doc))).toEqual(doc);
  });

  it("round-trips empty cells and middle empty rows", () => {
    const doc = [["a", "", "b"], [""], ["c"]];
    expect(parseTsv(serializeTsv(doc))).toEqual(doc);
  });

  it("round-trips CRLF serialized payload", () => {
    const doc = [["a", "b"]];
    const withCrlf = serializeTsv(doc).replace(/\n/g, "\r\n");
    expect(parseTsv(withCrlf)).toEqual(doc);
  });
});
