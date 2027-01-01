import { expect, test } from "vitest";
import { importCsv } from "../csv/csv.js";
import type { GridColumnMeta } from "../components/types.js";

const read = (column: Partial<GridColumnMeta>, ...texts: string[]) => {
  const result = importCsv(texts.map((text) => `"${text}"`).join("\n"), [{ id: "a", ...column }]);
  const failed = new Set(result.errors.map((error) => error.row));
  return result.rows!.map((row, index) => (failed.has(index + 1) ? "error" : row["a"]));
};

const decimal = { editor: "number", format: { style: "decimal" }, locale: "vi-VN" } as const;
const dong = { ...decimal, format: { style: "currency", currency: "VND" } } as const;

test("Vietnamese numbers and dong", () => {
  expect(read(decimal, "1.234,56", "12")).toEqual([1234.56, 12]);
  expect(read(dong, "1.234.567đ", "1.000 VNĐ", "5 ₫")).toEqual([1234567, 1000, 5]);
});

test("a column in two notations puts the ambiguous values in doubt", () => {
  // "1,5" reads one way only.
  expect(read(decimal, "1,234.50", "1.234", "12", "1,5")).toEqual(["error", "error", 12, 1.5]);
  expect(read(decimal, "1.234", "1,5")).toEqual([1234, 1.5]);
});

test("numbers that would change are errors", () => {
  const plain = { editor: "number" } as const;
  expect(read(plain, "0901234567", "007", "0", "0.5", "-0.5")).toEqual([
    "error",
    "error",
    0,
    0.5,
    -0.5,
  ]);
  expect(read(plain, "9007199254740993", "9007199254740992", "1000000000000000000")).toEqual([
    "error",
    9007199254740992,
    1e18,
  ]);
  expect(read(dong, "0012 đ")).toEqual(["error"]);
});

test("Vietnamese month names", () => {
  expect(
    read({ editor: "date" }, "1 tháng 2, 2026", "1 thg 2, 2026", "Ngày 3 Tháng 12 năm 2026"),
  ).toEqual(["2026-02-01", "2026-02-01", "2026-12-03"]);
});

test("select options match however the letters are composed", () => {
  const select = { editor: "select", options: ["Đà Nẵng"] } as const;
  expect(read(select, "Đà Nẵng".normalize("NFD"), "đà   nẵng")).toEqual(["Đà Nẵng", "Đà Nẵng"]);
});

test("text loses spaces and invisible characters at its ends", () => {
  expect(read({}, "\u00a0 SKU-1\u200b ")).toEqual(["SKU-1"]);
  expect(read({ trim: false }, " a ")).toEqual([" a "]);
  expect(read({ editor: "longtext" }, " a ")).toEqual([" a "]);
});
