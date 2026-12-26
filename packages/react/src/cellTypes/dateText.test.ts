import { describe, expect, it } from "vitest";
import { formatDate, isDate, isDateTime, parseDate, parseDateTime } from "./dateText.js";
import { defaultCellLabels as labels } from "./messages.js";

const date = (text: string, column: Parameters<typeof parseDate>[1] = undefined) => {
  const result = parseDate(text, column, labels);
  return result.ok ? result.value : result.message;
};
const dateTime = (text: string, column: Parameters<typeof parseDate>[1] = undefined) => {
  const result = parseDateTime(text, column, labels);
  return result.ok ? result.value : result.message;
};

describe("stored dates", () => {
  it("are real calendar days written as YYYY-MM-DD", () => {
    for (const value of ["2024-02-29", "0001-01-01", "0050-06-15", "2000-02-29", "9999-12-31"]) {
      expect(isDate(value)).toBe(true);
    }
    for (const value of ["2026-02-29", "1900-02-29", "2026-04-31", "2026-13-01", "2026-1-1", "", 3])
      expect(isDate(value)).toBe(false);
  });

  it("have a time without seconds or a zone when they are date-times", () => {
    expect(isDateTime("2026-02-01T23:59")).toBe(true);
    for (const value of ["2026-02-01T24:00", "2026-02-30T10:00", "2026-02-01T10:00Z", "2026-02-01"])
      expect(isDateTime(value)).toBe(false);
  });
});

describe("parseDate", () => {
  it("reads ISO dates and other text with the year first", () => {
    expect(date(" 2026-02-01 ")).toBe("2026-02-01");
    expect(date("2026/2/1")).toBe("2026-02-01");
    expect(date("2026-02-01T00:00:00.000Z")).toBe("2026-02-01");
    expect(date("2026-02-01 00:00")).toBe("2026-02-01");
    expect(date("")).toBe("");
  });

  it("rejects days that do not exist and times it would lose", () => {
    for (const text of ["2026-02-30", "31/04/2026", "2026-02-01T17:00:00Z", "2026-02-01 10:30"]) {
      expect(date(text)).toBe("Invalid date");
    }
    for (const text of ["tomorrow", "45000", "1/2/26", "2026-02/01", "1 Foo 2026"]) {
      expect(date(text)).toBe("Invalid date");
    }
  });

  it("reads day and month where only one order is possible", () => {
    expect(date("25/12/2026")).toBe("2026-12-25");
    expect(date("12/25/2026")).toBe("2026-12-25");
    expect(date("5.5.2026")).toBe("2026-05-05");
  });

  it("does not guess, unless the column says which comes first", () => {
    expect(date("01/02/2026")).toBe("Ambiguous date: use YYYY-MM-DD");
    // A language alone does not decide it.
    expect(date("01/02/2026", { locale: "en-GB" })).toBe("Ambiguous date: use YYYY-MM-DD");
    expect(date("01/02/2026", { dateOrder: "dmy" })).toBe("2026-02-01");
    expect(date("01/02/2026", { dateOrder: "mdy" })).toBe("2026-01-02");
    expect(date("12/25/2026", { dateOrder: "dmy" })).toBe("Invalid date");
  });

  it("reads month names in English and in the language of the column", () => {
    for (const text of ["1 Feb 2026", "Feb 1, 2026", "01-Feb-2026", "February 1 2026"]) {
      expect(date(text)).toBe("2026-02-01");
    }
    expect(date("1. März 2026")).toBe("Invalid date");
    expect(date("1. März 2026", { locale: "de-DE" })).toBe("2026-03-01");
  });
});

describe("parseDateTime", () => {
  it("reads the time on the wall", () => {
    expect(dateTime("2026-02-01T10:30")).toBe("2026-02-01T10:30");
    expect(dateTime("2026-02-01 9:05:00")).toBe("2026-02-01T09:05");
    expect(dateTime("Feb 1, 2026, 12:15 AM")).toBe("2026-02-01T00:15");
    expect(dateTime("25/12/2026 1:05 p.m.")).toBe("2026-12-25T13:05");
    expect(dateTime("2026-02-01")).toBe("2026-02-01T00:00");
    expect(dateTime("")).toBe("");
  });

  it("rejects a zone, seconds and times that do not exist", () => {
    for (const text of ["2026-02-01T10:30Z", "2026-02-01T10:30:00+07:00"]) {
      expect(dateTime(text)).toBe("Use a date and time without a time zone");
    }
    for (const text of ["2026-02-01T10:30:15", "2026-02-01 24:00", "2026-02-01 13:00 PM"]) {
      expect(dateTime(text)).toBe("Invalid date and time");
    }
    expect(dateTime("01/02/2026 10:30")).toBe("Ambiguous date: use YYYY-MM-DD");
  });
});

describe("formatDate", () => {
  it("shows the stored day in the language of the column", () => {
    expect(formatDate("2026-02-01")).toBe("Feb 1, 2026");
    expect(formatDate("2026-02-01", "en-GB")).toBe("1 Feb 2026");
    expect(formatDate("0050-06-15")).toBe("Jun 15, 50");
    expect(formatDate("2026-02-01T00:15")).toBe("Feb 1, 2026, 12:15 AM");
    expect(formatDate("2026-02-01T18:05", "de-DE")).toContain("18:05");
  });

  it("gives the same day in every time zone", () => {
    const zone = process.env.TZ;
    try {
      for (const name of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "America/Sao_Paulo"]) {
        process.env.TZ = name;
        expect(formatDate("2018-11-04")).toBe("Nov 4, 2018");
        expect(date("2018-11-04")).toBe("2018-11-04");
        expect(formatDate("2018-11-04T00:30")).toBe("Nov 4, 2018, 12:30 AM");
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });

  it("reads back what it shows", () => {
    for (const locale of ["en-US", "en-GB", "de-DE", "nl-NL"]) {
      for (let month = 1; month <= 12; month += 1) {
        const day = `2026-${String(month).padStart(2, "0")}-09`;
        expect(date(formatDate(day, locale), { locale })).toBe(day);
      }
    }
  });
});
