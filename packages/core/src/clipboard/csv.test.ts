import { describe, it, expect } from "vitest";
import { parseCsv, serializeCsv } from "./csv.js";

describe("parseCsv", () => {
  it("parses simple rectangular CSV", () => {
    expect(parseCsv("a,b\nc,d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("normalizes CRLF and lone CR row separators", () => {
    expect(parseCsv("a,b\r\nc,d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
    expect(parseCsv("a,b\rc,d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("preserves empty cells between commas", () => {
    expect(parseCsv("a,,b")).toEqual([["a", "", "b"]]);
    expect(parseCsv(",")).toEqual([["", ""]]);
  });

  it("handles trailing newline without an extra empty row", () => {
    expect(parseCsv("a\n")).toEqual([["a"]]);
    expect(parseCsv("a\nb\n")).toEqual([["a"], ["b"]]);
  });

  it("keeps further empty lines as rows with one empty field", () => {
    expect(parseCsv("a\n\n")).toEqual([["a"], [""]]);
    expect(parseCsv("\n")).toEqual([[""]]);
  });

  it("empty text yields zero rows", () => {
    expect(parseCsv("")).toEqual([]);
  });

  it("parses quoted fields with literal commas and newlines", () => {
    expect(parseCsv('"a,b"')).toEqual([["a,b"]]);
    expect(parseCsv('"a\nb"')).toEqual([["a\nb"]]);
  });

  it("parses doubled quotes inside quoted fields", () => {
    expect(parseCsv('"a""b"')).toEqual([['a"b']]);
  });

  it("treats mid-field quotes as literal", () => {
    expect(parseCsv('a"b')).toEqual([['a"b']]);
  });

  it("appends characters after the closing quote until the separator", () => {
    expect(parseCsv('"a"x')).toEqual([["ax"]]);
    expect(parseCsv('"a"x,b')).toEqual([["ax", "b"]]);
  });

  it("unterminated quote consumes the rest deterministically", () => {
    expect(parseCsv('"abc')).toEqual([["abc"]]);
    expect(parseCsv('"a,b')).toEqual([["a,b"]]);
  });

  it("mixed rows stay ragged without error", () => {
    expect(parseCsv("a,b,c\nd")).toEqual([["a", "b", "c"], ["d"]]);
  });

  it("strips a leading UTF-8 BOM", () => {
    expect(parseCsv("\uFEFFName,Age\nAlpha,30")).toEqual([
      ["Name", "Age"],
      ["Alpha", "30"],
    ]);
  });

  it("normalizes CR inside quoted fields to LF (documented limitation)", () => {
    expect(parseCsv('"a\rb"')).toEqual([["a\nb"]]);
    expect(parseCsv('"a\r\nb"')).toEqual([["a\nb"]]);
  });
});

describe("serializeCsv", () => {
  it("serializes plain rectangular data without quoting", () => {
    expect(
      serializeCsv([
        ["a", "b"],
        ["c", "d"],
      ]),
    ).toBe("a,b\nc,d");
  });

  it("quotes fields containing commas, newlines or quotes", () => {
    expect(serializeCsv([["a,b"]])).toBe('"a,b"');
    expect(serializeCsv([['a"b']])).toBe('"a""b"');
    expect(serializeCsv([["a\nb"]])).toBe('"a\nb"');
    expect(serializeCsv([["a\rb"]])).toBe('"a\rb"');
  });

  it("quotes fields with leading or trailing whitespace", () => {
    expect(serializeCsv([[" x "]])).toBe('" x "');
    expect(serializeCsv([["x "]])).toBe('"x "');
  });

  it("serializes without trailing newline", () => {
    expect(serializeCsv([["a"]])).toBe("a");
  });

  it("handles empty cells and empty rows", () => {
    expect(serializeCsv([["a", "", "b"]])).toBe("a,,b");
    expect(serializeCsv([[""]])).toBe("");
  });
});

describe("round-trips", () => {
  it("round-trips plain cells", () => {
    const doc = [
      ["a", "b"],
      ["c", "d"],
    ];
    expect(parseCsv(serializeCsv(doc))).toEqual(doc);
  });

  it("round-trips quoted cells with special characters", () => {
    const doc = [['he said "hi"', "comma,here", "line\nbreak", " padded "]];
    expect(parseCsv(serializeCsv(doc))).toEqual(doc);
  });

  it("round-trips empty cells and middle empty rows", () => {
    const doc = [["a", "", "b"], [""], ["c"]];
    expect(parseCsv(serializeCsv(doc))).toEqual(doc);
  });

  it("round-trips CRLF serialized payload", () => {
    const doc = [["a", "b"]];
    const withCrlf = serializeCsv(doc).replace(/\n/g, "\r\n");
    expect(parseCsv(withCrlf)).toEqual(doc);
  });
});
