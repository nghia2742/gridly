import type { GridColumnMeta, GridDurationSettings } from "../components/types.js";
import { DurationCellEditor } from "./editors.js";
import { describeValue, type CellLabels } from "./messages.js";
import { settingsOf } from "./settings.js";
import { plainText, type CellType, type ParsedText } from "./types.js";

const isSeconds = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const UNIT_SECONDS = { seconds: 1, minutes: 60, hours: 3600 };

/** `1:30`, `1:30:15`, `1h30`, `1h 30m 15s`, `90m`, `45s`, `1.5h`, and a number alone in `unit`. */
/** Thirty thousand years; more is a slip, and would be written as `1e+21`. */
const LONGEST = 1e12;

export function readDuration(text: string, column: GridColumnMeta | undefined): number | undefined {
  const seconds = secondsOf(text, column);
  return seconds !== undefined && seconds <= LONGEST ? seconds : undefined;
}

function secondsOf(text: string, column: GridColumnMeta | undefined): number | undefined {
  const { format = "h:mm", unit = "minutes" } = settingsOf<GridDurationSettings>(column);
  const typed = text.normalize("NFKC").trim().toLowerCase().replace(",", ".");
  const clock = /^(\d+):([0-5]\d)(?::([0-5]\d))?$/.exec(typed);
  if (clock !== null) {
    const [, first, second, third] = clock;
    if (third !== undefined) return Number(first) * 3600 + Number(second) * 60 + Number(third);
    // Two parts are hours and minutes, or in an `h:mm:ss` column minutes and seconds.
    const small = format === "h:mm:ss" ? 1 : 60;
    return (Number(first) * 60 + Number(second)) * small;
  }
  if (/^\d+(\.\d+)?$/.test(typed)) return Math.round(Number(typed) * UNIT_SECONDS[unit]);
  // "1h30" leaves the "m" out.
  const parts =
    /^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*(?:m(?:in)?|(?<=h\s*\d+)))?\s*(?:(\d+)\s*s)?$/.exec(
      typed,
    );
  if (parts === null || typed === "") return undefined;
  const [, hours = "0", minutes = "0", seconds = "0"] = parts;
  return Math.round(Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds));
}

const two = (value: number) => String(value).padStart(2, "0");

export function showDuration(value: number, column: GridColumnMeta | undefined): string {
  const { format = "h:mm" } = settingsOf<GridDurationSettings>(column);
  const total = Math.round(value);
  const [hours, minutes, seconds] = [
    Math.floor(total / 3600),
    Math.floor(total / 60) % 60,
    total % 60,
  ];
  // Seconds the format has no place for would be lost by a copy.
  return format === "h:mm:ss" || seconds !== 0
    ? `${hours}:${two(minutes)}:${two(seconds)}`
    : `${hours}:${two(minutes)}`;
}

function parse(text: string, column: GridColumnMeta | undefined, labels: CellLabels): ParsedText {
  if (text.trim() === "") return { ok: true, value: "" };
  const value = readDuration(text, column);
  return value === undefined ? { ok: false, message: labels.invalidDuration } : { ok: true, value };
}

/** A length of time, held as a number of seconds. */
export const durationType: CellType = {
  valueKind: "number",
  parse: (text, column, _source, labels) => parse(text, column, labels),
  format: (value, column) => (isSeconds(value) ? showDuration(value, column) : plainText(value)),
  toText: (value, column) => (isSeconds(value) ? showDuration(value, column) : plainText(value)),
  validate: (value, _column, labels) => {
    if (value === "" || value == null || isSeconds(value)) return null;
    return typeof value === "string"
      ? labels.invalidDuration
      : labels.invalidType("number", describeValue(value));
  },
  empty: () => "",
  Editor: DurationCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: true,
};
