import { describe, expect, it } from "vitest";
import { resolveColumns } from "../columns/resolveColumns.js";
import type { GridColumnMeta } from "../components/types.js";
import { exportCsv, importCsv } from "../csv/csv.js";
import { conditionTest } from "../filter/condition.js";
import { cellTextReader, shownTextReader } from "../find/cellText.js";
import { replaceInCell } from "../find/replace.js";
import { prepareCellValue } from "../editing/cellValue.js";
import { cellTypeOf } from "./index.js";

const column = (editor: GridColumnMeta["editor"]): GridColumnMeta =>
  resolveColumns([{ id: "a", editor: editor! }])[0]!;

const read = (of: GridColumnMeta, text: string) => prepareCellValue(of, undefined, text, "paste");

describe("resolveColumns", () => {
  it("returns the same array when there is nothing to fill in", () => {
    const columns: GridColumnMeta[] = [{ id: "a", editor: "phone" }];
    expect(resolveColumns(columns)).toBe(columns);
  });

  it("moves the choices of a select's settings to the column", () => {
    const resolved = column({ type: "select", options: ["x"], searchable: true });
    expect(resolved).toMatchObject({ editor: "select", options: ["x"], searchable: true });
  });
});

describe("time", () => {
  const time = column("time");

  it.each([
    ["8:30", "08:30"],
    ["08:30:00", "08:30"],
    ["8h30", "08:30"],
    ["8h", "08:00"],
    ["8:30 PM", "20:30"],
    ["12:00 a.m.", "00:00"],
    ["8:30 SA", "08:30"],
    ["8:30 CH", "20:30"],
    ["", ""],
  ])("reads %j", (text, value) => {
    expect(read(time, text)).toEqual({ ok: true, value });
  });

  it.each(["8", "830", "24:00", "8:60", "13:00 PM", "8:30:15", "noon"])("keeps %j", (text) => {
    expect(read(time, text)).toMatchObject({ ok: false, value: text });
  });

  it("checks min, max and step", () => {
    const office = column({ type: "time", min: "08:15", max: "17:00", step: 30, hour12: false });
    expect(read(office, "08:45").ok).toBe(true);
    expect(read(office, "08:00")).toMatchObject({ message: "Must be 08:15 or later" });
    expect(read(office, "18:00")).toMatchObject({ message: "Must be 17:00 or earlier" });
    expect(read(office, "09:00")).toMatchObject({ message: "Must be in steps of 30 minutes" });
  });

  it("shows the clock of hour12", () => {
    const shown = (hour12: boolean) => {
      const of = column({ type: "time", hour12 });
      return cellTypeOf(of).format("00:05", of, {} as never);
    };
    expect(shown(false)).toBe("00:05");
    expect(shown(true)).toBe("12:05 AM");
  });
});

describe("phone", () => {
  const vn = column({ type: "phone", country: "VN" });

  it.each([
    "0901234567",
    "901234567",
    "0901 234 567",
    "(090) 123-4567",
    "+84 901 234 567",
    "+84 (0)901 234 567",
    "0084901234567",
    "84901234567",
  ])("reads %j as one number", (text) => {
    expect(read(vn, text)).toEqual({ ok: true, value: "0901234567" });
  });

  it.each(["12345", "09012345678", "090123456a", "+"])("keeps %j", (text) => {
    expect(read(vn, text)).toMatchObject({ ok: false, value: text });
  });

  it("keeps the number of another country as international", () => {
    expect(read(vn, "+1 415 555 0100")).toEqual({ ok: true, value: "+14155550100" });
  });

  it("does not guess without a country", () => {
    const plain = column("phone");
    expect(read(plain, "901 234 567")).toEqual({ ok: true, value: "901234567" });
    expect(read(plain, "+84 901")).toEqual({ ok: true, value: "+84901" });
  });

  it("shows and stores as asked", () => {
    const abroad = column({
      type: "phone",
      country: "VN",
      format: "international",
      store: "international",
    });
    expect(read(abroad, "0901234567")).toEqual({ ok: true, value: "+84901234567" });
    expect(cellTypeOf(abroad).toText("+84901234567", abroad)).toBe("+84 901 234 567");
    const dotted = column({ type: "phone", country: "VN", format: "####.###.###" });
    expect(cellTypeOf(dotted).toText("0901234567", dotted)).toBe("0901.234.567");
    // A pattern that would not read back is shown, but not copied.
    const odd = column({ type: "phone", country: "VN", format: "Tel ##########" });
    expect(cellTypeOf(odd).toText("0901234567", odd)).toBe("0901234567");
  });

  it("round-trips through CSV", () => {
    const columns: GridColumnMeta[] = [{ id: "a", editor: { type: "phone", country: "VN" } }];
    const csv = exportCsv([{ a: "0901234567" }], columns);
    expect(csv).toContain("0901 234 567");
    expect(importCsv(csv, columns, { hasHeaderRow: true })).toMatchObject({
      ok: true,
      rows: [{ a: "0901234567" }],
    });
  });
});

describe("duration", () => {
  const short = column("duration");
  const long = column({ type: "duration", format: "h:mm:ss" });

  it.each([
    ["1:30", 5400],
    ["1h30", 5400],
    ["1h 30m", 5400],
    ["90m", 5400],
    ["1.5h", 5400],
    ["90", 5400],
    ["45s", 45],
    ["1:00:15", 3615],
  ])("reads %j", (text, value) => {
    expect(read(short, text)).toEqual({ ok: true, value });
  });

  it("reads two parts as minutes and seconds in h:mm:ss", () => {
    expect(read(long, "1:30")).toEqual({ ok: true, value: 90 });
  });

  it.each(["1:75", "abc", "-1", "h", "30x"])("keeps %j", (text) => {
    expect(read(short, text)).toMatchObject({ ok: false, value: text });
  });

  it("copies what reads back", () => {
    for (const value of [0, 5400, 3615]) {
      const text = cellTypeOf(short).toText(value, short);
      expect(read(short, text)).toEqual({ ok: true, value });
    }
  });
});

describe("rating", () => {
  const stars = column("rating");

  it.each(["4", "4/5", "★★★★☆", "★★★★"])("reads %j", (text) => {
    expect(read(stars, text)).toEqual({ ok: true, value: 4 });
  });

  it.each(["6", "4/10", "3.5", "good"])("keeps %j", (text) => {
    expect(read(stars, text)).toMatchObject({ ok: false, value: text });
  });
});

describe("person", () => {
  const people = [
    { id: "u1", name: "An Nguyễn", email: "an@acme.vn" },
    { id: "u2", name: "Bình Trần", email: "binh@acme.vn" },
    { id: "u3", name: "Bình Trần", email: "binh2@acme.vn" },
  ];
  const one = column({ type: "person", people });
  const many = column({ type: "person", people, multiple: true });

  it.each(["u1", "An Nguyễn", "an nguyễn", "AN@acme.vn"])("reads %j", (text) => {
    expect(read(one, text)).toEqual({ ok: true, value: "u1" });
  });

  it("does not guess between two people with one name", () => {
    expect(read(one, "Bình Trần")).toMatchObject({ ok: false });
    expect(read(one, "binh2@acme.vn")).toEqual({ ok: true, value: "u3" });
  });

  it("reads several, and copies what reads back", () => {
    expect(read(many, "An Nguyễn, binh@acme.vn")).toEqual({ ok: true, value: ["u1", "u2"] });
    const text = cellTypeOf(many).toText(["u1", "u3"], many);
    expect(text).toBe("An Nguyễn,binh2@acme.vn");
    expect(read(many, text)).toEqual({ ok: true, value: ["u1", "u3"] });
  });
});

describe("settings of the older types", () => {
  it("cases and limits text", () => {
    const code = column({ type: "text", case: "upper", maxLength: 4 });
    expect(read(code, " ab12 ")).toEqual({ ok: true, value: "AB12" });
    expect(read(code, "abcde")).toMatchObject({ message: "At most 4 characters" });
    const name = column({ type: "text", case: "capitalize" });
    expect(read(name, "nguyễn văn an")).toEqual({ ok: true, value: "Nguyễn Văn An" });
  });

  it("limits a number and reads its unit", () => {
    const weight = column({ type: "number", min: 0, max: 100, unit: "kg" });
    expect(read(weight, "12 kg")).toEqual({ ok: true, value: 12 });
    expect(read(weight, "-1")).toMatchObject({ message: "Must be 0 or more" });
    expect(read(weight, "101")).toMatchObject({ message: "Must be 100 or less" });
    expect(read(weight, "kg")).toMatchObject({ ok: false });
  });

  it("moves format and dateOrder to the column", () => {
    const money = column({ type: "number", format: { style: "percent" } });
    expect(read(money, "45%")).toEqual({ ok: true, value: 0.45 });
    const day = column({ type: "date", dateOrder: "dmy" });
    expect(read(day, "01/02/2026")).toEqual({ ok: true, value: "2026-02-01" });
    expect(column({ type: "duration", format: "h:mm" })).not.toHaveProperty("format");
  });

  it("limits a date", () => {
    const due = column({ type: "datetime", min: "2026-01-01", max: "2026-12-31" });
    expect(read(due, "2026-12-31 23:00").ok).toBe(true);
    expect(read(due, "2027-01-01 00:00")).toMatchObject({ ok: false });
    expect(read(due, "2025-12-31 00:00")).toMatchObject({ ok: false });
  });

  it("reads and copies the words of a checkbox", () => {
    const paid = column({ type: "checkbox", text: { checked: "Có", unchecked: "Không" } });
    expect(read(paid, "có")).toEqual({ ok: true, value: true });
    expect(read(paid, "Không")).toEqual({ ok: true, value: false });
    expect(cellTypeOf(paid).toText(true, paid)).toBe("Có");
  });

  it("keeps a new choice with allowNew", () => {
    const tags = column({ type: "multiselect", options: ["a"], allowNew: true });
    expect(read(tags, "a, b")).toEqual({ ok: true, value: ["a", "b"] });
    const one = column({ type: "select", options: ["a"], allowNew: true });
    expect(read(one, "b")).toEqual({ ok: true, value: "b" });
  });

  it("takes only the domains of an email column", () => {
    const work = column({ type: "email", domains: ["acme.com"] });
    expect(read(work, "a@ACME.com").ok).toBe(true);
    expect(read(work, "a@gmail.com")).toMatchObject({ message: "Use an address at acme.com" });
  });
});

describe("file", () => {
  const files = column({ type: "file", maxFiles: 2 });
  const value = [{ name: "a b.pdf", url: "https://x.test/a%20b.pdf" }];

  it("reads addresses, and copies what reads back", () => {
    const text = cellTypeOf(files).toText(value, files);
    expect(read(files, text)).toEqual({ ok: true, value });
  });

  it.each(["javascript:alert(1)", "data:text/html,x", "//evil.test/x", "report.pdf"])(
    "keeps %j",
    (text) => {
      expect(read(files, text)).toMatchObject({ ok: false, value: text });
    },
  );

  it("refuses more files than maxFiles", () => {
    expect(read(files, "/1, /2, /3")).toMatchObject({ message: "At most 2 files" });
  });

  it("writes addresses to CSV, not JSON", () => {
    expect(exportCsv([{ a: value }], [files], { includeHeader: false })).toBe(value[0]!.url);
  });
});

describe("found by the tester", () => {
  it.each(["/\\example.org/x", "https://a.test/\\b", "/a\u0001b"])(
    "BUG-053: refuses the file address %j",
    (text) => {
      expect(read(column("file"), text)).toMatchObject({ ok: false });
    },
  );

  it("BUG-054, BUG-061: filters by what a cell shows", () => {
    const has = (of: GridColumnMeta, cell: unknown, wanted: string) =>
      conditionTest({ operator: "contains", value: wanted }, of)(cell);
    expect(has(column("file"), [{ name: "a.txt", url: "/1" }], "a.txt")).toBe(true);
    expect(has(column("file"), [{ name: "a.txt", url: "/1" }], "object")).toBe(false);
    expect(has(column({ type: "phone", country: "VN" }), "0901234567", "0901 234")).toBe(true);
    expect(has(column("time"), "09:00", "9:00 AM")).toBe(true);
  });

  it("BUG-057, BUG-058, BUG-063: people with a comma, by name, with one name", () => {
    const people = [
      { id: "u1", name: "Doe, Jane" },
      { id: "u2", name: "Alex Kim", email: "a@x.test" },
      { id: "u3", name: "Alex Kim", email: "b@x.test" },
    ];
    const many = column({ type: "person", people, multiple: true });
    expect(read(many, "Doe, Jane")).toEqual({ ok: true, value: ["u1"] });
    const one = column({ type: "person", people });
    expect(cellTypeOf(one).sortText!("u1", one)).toBe("Doe, Jane");
    expect(one.options!.map((option) => (option as { label: string }).label)).toContain(
      "Alex Kim (b@x.test)",
    );
  });

  it("BUG-060: finds the words of a checkbox and a unit", () => {
    const paid = column({ type: "checkbox", text: { checked: "Có", unchecked: "Không" } });
    expect(cellTextReader(paid)(true)).toBe("Có");
    const weight = column({ type: "number", unit: "kg" });
    expect(shownTextReader(weight)!.read(12)).toBe("12 kg");
  });

  it("BUG-065: refuses a huge duration and ignores empty domains", () => {
    expect(read(column("duration"), "9".repeat(22))).toMatchObject({ ok: false });
    expect(read(column({ type: "email", domains: [] }), "a@b.com").ok).toBe(true);
  });
});

it("BUG-071: replaces the words of a checkbox", () => {
  const paid = column({ type: "checkbox", text: { checked: "Có", unchecked: "Không" } });
  const options = { matchCase: false, wholeCell: false };
  expect(
    replaceInCell(paid, false, false, { query: "Không", by: "Có", options }, { a: false }),
  ).toEqual({ value: true });
});

describe("found in review", () => {
  it.each([
    ["IN", "9876543210", "98765 43210"],
    ["CN", "13812345678", "13812345678"],
  ])("adds no 0 to a mobile number of %s", (country, number, shown) => {
    const of = column({ type: "phone", country });
    expect(read(of, number)).toEqual({ ok: true, value: number });
    expect(cellTypeOf(of).toText(number, of)).toBe(shown);
  });

  it("replaces in the address of one file and keeps the others", () => {
    const value = [
      { name: "Contract", url: "/old/1", size: 5 },
      { name: "b.png", url: "/x/b.png" },
    ];
    const options = { matchCase: false, wholeCell: false };
    expect(
      replaceInCell(column("file"), value, value, { query: "old", by: "new", options }, {}),
    ).toEqual({ value: [{ name: "Contract", url: "/new/1", size: 5 }, value[1]] });
  });
});
