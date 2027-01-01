// @vitest-environment jsdom
import { expect, test } from "vitest";
import { fillMerged } from "../clipboard/merged.js";
import { losesDigits, notationDoubt, readsTwoWays } from "../cellTypes/numberFormat.js";

test("a text Excel lets run over empty cells does not fill them", () => {
  const html =
    "<table><tr><td colspan=3 style='mso-ignore:colspan'>A long note</td><td>x1</td></tr></table>";
  const matrix = [["A long note", "", "", "x1"]];
  expect(fillMerged(matrix, html)).toEqual({ matrix, filled: 0 });
});

test("an empty merged cell fills nothing", () => {
  const html = "<table><tr><td colspan=2></td></tr></table>";
  expect(fillMerged([["", ""]], html).filled).toBe(0);
});

test("the digits of an exponent are not digits of the number", () => {
  expect(losesDigits("1.1102230246251565e-16", 1.1102230246251565e-16)).toBe(false);
  expect(losesDigits("9007199254740993", Number("9007199254740993"))).toBe(true);
});

test("a number that reads two ways is known", () => {
  expect(readsTwoWays("1.234", { style: "decimal" }, "vi-VN")).toBe(true);
  expect(readsTwoWays("1,5", { style: "decimal" }, "vi-VN")).toBe(false);
});

test("three decimals in a currency without any are in doubt", () => {
  const vnd = { style: "currency", currency: "VND" } as const;
  expect(notationDoubt(["250,000"], vnd, "vi-VN")("250,000")).toBe(true);
  expect(notationDoubt(["250.000"], vnd, "vi-VN")("250.000")).toBe(false);
  const usd = { style: "currency", currency: "USD" } as const;
  expect(notationDoubt(["1.250"], usd, "en-US")("1.250")).toBe(false);
});
