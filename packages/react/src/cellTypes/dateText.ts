import type { GridColumnMeta } from "../components/types.js";
import type { CellLabels } from "./messages.js";
import { cached, DEFAULT_LOCALE } from "./numberFormat.js";
import type { ParsedText } from "./types.js";

/**
 * Dates are text from end to end: `YYYY-MM-DD`, and `YYYY-MM-DDTHH:mm` for a
 * date with a time, which is the time on the wall and belongs to no time zone.
 * `Date` is only used in UTC, to look up month names and to lay out a date for
 * display, so no time zone can move a value to another day.
 */

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** The date as text, or undefined when there is no such day. */
function dateOf(year: number, month: number, day: number): string | undefined {
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return undefined;
  }
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

function utc(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  const date = new Date(0);
  // Not Date.UTC, which reads the years 0 to 99 as 1900 to 1999.
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute);
  return date;
}

/** Whether the value is a real calendar day as `YYYY-MM-DD`. */
export function isDate(value: unknown): value is string {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  return match !== null && dateOf(Number(match[1]), Number(match[2]), Number(match[3])) === value;
}

/** Whether the value is a real day and time as `YYYY-MM-DDTHH:mm`. */
export function isDateTime(value: unknown): value is string {
  return (
    typeof value === "string" &&
    isDate(value.slice(0, 10)) &&
    /^T([01]\d|2[0-3]):[0-5]\d$/.test(value.slice(10))
  );
}

/** Month numbers by lower-case name, long and short, in English and in the given language. */
const monthNames = cached((locale: string) => {
  const names = new Map<string, number>();
  for (const tag of [locale, DEFAULT_LOCALE]) {
    for (const style of ["long", "short"] as const) {
      const format = new Intl.DateTimeFormat(tag, {
        day: "numeric",
        month: style,
        timeZone: "UTC",
        calendar: "gregory",
      });
      for (let month = 1; month <= 12; month += 1) {
        const parts = format.formatToParts(utc(2024, month, 1));
        const name = parts.find((part) => part.type === "month")?.value ?? "";
        names.set(name.toLowerCase().replace(/\.$/, ""), month);
      }
    }
  }
  return names;
});

type DateColumn = Pick<GridColumnMeta, "locale" | "dateOrder"> | undefined;

function readDate(text: string, column: DateColumn): string | "ambiguous" | undefined {
  // The year first can only be followed by the month.
  const iso = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(text);
  if (iso !== null) return dateOf(Number(iso[1]), Number(iso[3]), Number(iso[4]));

  const numeric = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})$/.exec(text);
  if (numeric !== null) {
    const [first, second, year] = [Number(numeric[1]), Number(numeric[3]), Number(numeric[4])];
    const dayFirst = dateOf(year, second, first);
    const monthFirst = dateOf(year, first, second);
    if (column?.dateOrder !== undefined) {
      return column.dateOrder === "dmy" ? dayFirst : monthFirst;
    }
    if (dayFirst !== undefined && monthFirst !== undefined && dayFirst !== monthFirst) {
      return "ambiguous";
    }
    return dayFirst ?? monthFirst;
  }

  // "1 tháng 2, 2026" and "ngày 1 thg 2 năm 2026", where the month is a number after its word.
  const vietnamese =
    /^(?:ngày\s+)?(\d{1,2})\s+(?:tháng|thg)\s+(\d{1,2}),?\s+(?:năm\s+)?(\d{4})$/iu.exec(text);
  if (vietnamese !== null) {
    return dateOf(Number(vietnamese[3]), Number(vietnamese[2]), Number(vietnamese[1]));
  }

  // "1 Feb 2026", "01-Feb-2026" and "Feb 1, 2026".
  const dayName = /^(\d{1,2})\.?[\s-]+(\p{L}+)\.?,?[\s-]+(\d{4})$/u.exec(text);
  const nameDay = /^(\p{L}+)\.?\s+(\d{1,2}),?\s+(\d{4})$/u.exec(text);
  const [name, day, year] =
    dayName !== null
      ? [dayName[2], dayName[1], dayName[3]]
      : [nameDay?.[1], nameDay?.[2], nameDay?.[3]];
  const month = monthNames(column?.locale ?? DEFAULT_LOCALE).get(name?.toLowerCase() ?? "");
  return month === undefined ? undefined : dateOf(Number(year), month, Number(day));
}

const TIME =
  /^(.*?\d)(?:T|,?\s+)(\d{1,2}):(\d{2})(:\d{2}(?:\.\d+)?)?\s*(?:([ap])\.?m\.?)?(\s*(?:Z|UTC|GMT)|\s*[+-]\d{2}:?\d{2})?$/i;

/** Splits text into its date and its time of day; undefined when the time is not one. */
function splitTime(
  text: string,
): { date: string; time: string; exact: boolean; zone: string } | undefined {
  const match = TIME.exec(text);
  if (match === null) return { date: text, time: "00:00", exact: true, zone: "" };
  const [, date = "", hours, minutes, seconds = "", half, zone = ""] = match;
  let hour = Number(hours);
  if (half !== undefined) {
    if (hour < 1 || hour > 12) return undefined;
    hour = (hour % 12) + (half.toLowerCase() === "p" ? 12 : 0);
  }
  if (hour > 23 || Number(minutes) > 59) return undefined;
  return {
    date,
    time: `${pad(hour)}:${minutes ?? "00"}`,
    // Seconds have no place in the value, and dropping them would change it.
    exact: !/[1-9]/.test(seconds),
    zone: zone.trim(),
  };
}

export function parseDate(text: string, column: DateColumn, labels: CellLabels): ParsedText {
  const trimmed = text.normalize("NFKC").trim();
  if (trimmed === "") return { ok: true, value: "" };
  const invalid = { ok: false, message: labels.invalidDate } as const;
  const parts = splitTime(trimmed);
  // Midnight says nothing more than the day; any other time would be lost.
  if (parts === undefined || parts.time !== "00:00" || !parts.exact) return invalid;
  if (!["", "z", "utc", "gmt"].includes(parts.zone.toLowerCase())) return invalid;
  const date = readDate(parts.date, column);
  if (date === "ambiguous") return { ok: false, message: labels.ambiguousDate };
  return date === undefined ? invalid : { ok: true, value: date };
}

export function parseDateTime(text: string, column: DateColumn, labels: CellLabels): ParsedText {
  const trimmed = text.normalize("NFKC").trim();
  if (trimmed === "") return { ok: true, value: "" };
  const invalid = { ok: false, message: labels.invalidDateTime } as const;
  const parts = splitTime(trimmed);
  if (parts === undefined || !parts.exact) return invalid;
  if (parts.zone !== "") return { ok: false, message: labels.dateTimeWithZone };
  const date = readDate(parts.date, column);
  if (date === "ambiguous") return { ok: false, message: labels.ambiguousDate };
  return date === undefined ? invalid : { ok: true, value: `${date}T${parts.time}` };
}

const formatterOf = cached((key: string) => {
  const [locale = DEFAULT_LOCALE, kind, style, hour12] = key.split("|");
  return new Intl.DateTimeFormat(locale, {
    year: style === "short" ? "2-digit" : "numeric",
    month: style === "short" ? "numeric" : style === "long" ? "long" : "short",
    day: "numeric",
    ...(kind === "datetime" ? { hour: "numeric", minute: "2-digit" } : {}),
    ...(hour12 === "true" ? { hourCycle: "h12" } : hour12 === "false" ? { hourCycle: "h23" } : {}),
    timeZone: "UTC",
  });
});

/** Shows a stored date or date and time in the column's language. */
export function formatDate(
  value: string,
  locale: string = DEFAULT_LOCALE,
  { dateStyle, hour12 }: { dateStyle?: "short" | "long"; hour12?: boolean } = {},
): string {
  const [year = 0, month = 1, day = 1, hour, minute] = value.split(/[-T:]/).map(Number);
  const kind = hour === undefined ? "date" : "datetime";
  const text = formatterOf(`${locale}|${kind}|${dateStyle}|${hour12}`).format(
    utc(year, month, day, hour, minute),
  );
  // Node and browsers can ship different ICU versions, which disagree on the kind of space.
  return text.replace(/[\u202f\u00a0]/g, " ");
}
