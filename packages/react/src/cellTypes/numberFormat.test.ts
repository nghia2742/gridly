import { describe, expect, it } from "vitest";
import type { GridNumberFormat } from "../components/types.js";
import {
  formatNumber,
  numberToEditText,
  numberToText,
  parseFormattedNumber as parse,
} from "./numberFormat.js";

const usd: GridNumberFormat = { style: "currency", currency: "USD" };
const eur: GridNumberFormat = { style: "currency", currency: "EUR" };
const percent: GridNumberFormat = { style: "percent" };

describe("parseFormattedNumber", () => {
  it("reads amounts with symbol, groups and sign", () => {
    for (const text of ["$1,200", "1200", "1,200.00", "USD 1,200", "1,200 usd", " $ 1,200 "]) {
      expect(parse(text, usd)).toBe(1200);
    }
    for (const text of ["-$1,200", "$-1,200", "($1,200)", "$(1,200.00)", "\u22121,200", "1,200-"]) {
      expect(parse(text, usd)).toBe(-1200);
    }
    expect(parse("$.5", usd)).toBe(0.5);
  });

  it("follows the separators of the locale", () => {
    expect(parse("1.200,50", eur, "de-DE")).toBe(1200.5);
    expect(parse("1.200,50 €", eur, "de-DE")).toBe(1200.5);
    expect(parse("1.200", eur, "de-DE")).toBe(1200);
    expect(parse("1\u202f200,50 €", eur, "fr-FR")).toBe(1200.5);
    expect(parse("1 200,50", eur, "fr-FR")).toBe(1200.5);
    expect(parse("12,34,567", usd, "en-IN")).toBe(1234567);
    expect(parse("CHF 1'200.50", { style: "currency", currency: "CHF" }, "de-CH")).toBe(1200.5);
    expect(parse("١٬٢٠٠٫٥", usd, "ar-EG")).toBe(1200.5);
  });

  it("rejects what another notation would read differently", () => {
    for (const text of ["1.200,50", "1,20", "0,200", "12,00", "1,2000", "1 200"]) {
      expect(parse(text, usd)).toBeUndefined();
    }
    for (const text of ["", "$", "abc", "€5", "45%", "(-5)", "--5", "1.2.3", "Infinity", "1e5"]) {
      expect(parse(text, usd)).toBeUndefined();
    }
    expect(parse("$5", percent)).toBeUndefined();
  });

  it("reads a percentage as its fraction, exactly", () => {
    expect(parse("45%", percent)).toBe(0.45);
    expect(parse("-0.7 %", percent)).toBe(-0.007);
    expect(parse("(7%)", percent)).toBe(-0.07);
    expect(parse("45,5 %", percent, "de-DE")).toBe(0.455);
  });

  it("takes a bare number as it is, but as a percentage when it is typed", () => {
    expect(parse("0.45", percent)).toBe(0.45);
    expect(parse("45", percent, "en-US", true)).toBe(0.45);
    expect(parse("45%", percent, "en-US", true)).toBe(0.45);
    expect(parse("45", usd, "en-US", true)).toBe(45);
  });
});

describe("copied and edited text", () => {
  const values = [
    0,
    1,
    -1200.5,
    0.07,
    0.29,
    1.005,
    1e21,
    1.5e-9,
    123456789.123456,
    0.1 + 0.2,
    -5e-324,
    1.7e308,
    1234.5,
    1.234,
  ];

  it("reads back as the same number in every locale", () => {
    for (const locale of ["en-US", "de-DE", "fr-FR", "de-CH", "en-IN", "ar-EG", "vi-VN"]) {
      for (const value of values) {
        for (const format of [usd, percent]) {
          expect(parse(numberToText(value, locale), format, locale)).toBe(value);
          const edited = numberToEditText(value, format, locale);
          expect(parse(edited, format, locale, true)).toBe(value);
        }
      }
    }
  });

  it("shows every digit without groups", () => {
    expect(numberToText(1200.5, "de-DE")).toBe("1200,5");
    expect(numberToEditText(0.07, percent)).toBe("7%");
    expect(numberToEditText(0.12345, percent)).toBe("12.345%");
    expect(numberToEditText(1200, usd)).toBe("1200");
  });
});

describe("formatNumber", () => {
  it("shows money and percentages, and reads them back", () => {
    expect(formatNumber(1200, usd)).toBe("$1,200.00");
    expect(formatNumber(-1200.5, { ...usd, decimals: 0 })).toBe("-$1,201");
    expect(formatNumber(0.45, percent)).toBe("45%");
    expect(formatNumber(0.4567, percent)).toBe("45.67%");
    expect(formatNumber(0.45, { ...percent, decimals: 1 })).toBe("45.0%");
    for (const locale of ["en-US", "de-DE", "fr-FR", "vi-VN", "da-DK", "ar-EG", "ja-JP"]) {
      for (const currency of ["USD", "EUR", "VND", "DKK", "JPY"]) {
        const format: GridNumberFormat = { style: "currency", currency };
        expect(parse(formatNumber(-1234567, format, locale), format, locale)).toBe(-1234567);
      }
      expect(parse(formatNumber(0.4567, percent, locale), percent, locale)).toBe(0.4567);
    }
  });
});
