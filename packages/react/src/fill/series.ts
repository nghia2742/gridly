/** Next value of a series; `index` counts from the first source value and may be negative. */
export type Series = (index: number) => unknown;

const DAY = 86_400_000;

/** Digits after the decimal point in the shortest text of a number, also for 1e-7. */
export function decimalPlaces(value: number): number {
  const [digits = "", exponent = "0"] = String(value).split("e");
  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(exponent));
}

/** Rounds away floating-point noise; adding 0 turns -0 into 0. */
export function roundTo(value: number, places: number): number {
  return Number(value.toFixed(Math.min(100, places))) + 0;
}

function numberSeries(values: readonly number[]): Series | null {
  const first = values[0] ?? 0;
  const last = values.at(-1) ?? 0;
  const step = values.length === 1 ? 1 : (last - first) / (values.length - 1);
  // A few units in the last place: 0.3 - 0.2 and 0.2 - 0.1 are the same step.
  const noise = 2 ** -50 * values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  const constant = values.every(
    (value, index) => Math.abs(value - (first + step * index)) <= noise,
  );
  if (!constant) return null;
  const places = values.reduce((max, value) => Math.max(max, decimalPlaces(value)), 0);
  return (index) => roundTo(first + step * index, places);
}

interface DateParts {
  year: number;
  /** From 0. */
  month: number;
  day: number;
  /** Days since 1970-01-01. */
  dayNumber: number;
}

function parseDate(value: unknown): DateParts | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00Z`);
  // Some engines roll 2026-02-30 over to March instead of refusing it.
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) return null;
  const date = new Date(time);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
    dayNumber: time / DAY,
  };
}

/** `YYYY-MM-DD`, or undefined for a date that has no such text. */
function dateText(time: number): string | undefined {
  const date = new Date(time);
  if (Number.isNaN(date.getTime())) return undefined;
  const text = date.toISOString();
  return /^\d{4}-/.test(text) ? text.slice(0, 10) : undefined;
}

function evenStep(values: readonly number[]): number | null {
  const step = (values[1] ?? 0) - (values[0] ?? 0);
  return values.every((value, index) => value === (values[0] ?? 0) + step * index) ? step : null;
}

function dateSeries(dates: readonly DateParts[]): Series | null {
  const [first] = dates;
  if (first === undefined) return null;
  if (dates.length === 1) return (index) => dateText((first.dayNumber + index) * DAY);
  // Months first: the 15th of January and of February are a month apart, not 31 days.
  const firstMonth = first.year * 12 + first.month;
  const months = evenStep(dates.map((date) => date.year * 12 + date.month));
  if (months !== null && months !== 0 && dates.every((date) => date.day === first.day)) {
    return (index) => {
      const month = firstMonth + months * index;
      const start = new Date(0);
      start.setUTCFullYear(Math.floor(month / 12), (((month % 12) + 12) % 12) + 1, 0);
      // The 31st becomes the last day of a shorter month, and returns after it.
      start.setUTCDate(Math.min(first.day, start.getUTCDate()));
      return dateText(start.getTime());
    };
  }
  const days = evenStep(dates.map((date) => date.dayNumber));
  if (days === null) return null;
  return (index) => dateText((first.dayNumber + days * index) * DAY);
}

/**
 * The series that the source values begin, or null when they are none: numbers
 * with a constant step, or `YYYY-MM-DD` dates a constant number of days or
 * months apart. One value counts on by 1 or by a day.
 */
export function detectSeries(values: readonly unknown[]): Series | null {
  if (values.length === 0) return null;
  if (values.every((value): value is number => Number.isFinite(value))) return numberSeries(values);
  const dates: DateParts[] = [];
  for (const value of values) {
    const date = parseDate(value);
    if (date === null) return null;
    dates.push(date);
  }
  return dateSeries(dates);
}
