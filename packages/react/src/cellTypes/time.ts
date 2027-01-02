import type { GridColumnMeta, GridTimeSettings } from "../components/types.js";
import { TimeCellEditor } from "./editors.js";
import { describeValue, type CellLabels } from "./messages.js";
import { cached, DEFAULT_LOCALE } from "./numberFormat.js";
import { settingsOf } from "./settings.js";
import { plainText, type CellType, type ParsedText } from "./types.js";

const STORED = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Whether the value is a time of day as `HH:mm`. */
export const isTime = (value: unknown): value is string =>
  typeof value === "string" && STORED.test(value);

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** `8:30`, `08:30:00`, `8h30`, `8h`, `8:30 PM`, and `8:30 SA` or `CH` as Vietnamese writes it. */
const TYPED =
  /^(\d{1,2})(?:(?:\s*[:h]\s*)(\d{2})(?::00(?:\.0+)?)?|(\s*h))?\s*([ap]\.?m\.?|sa|ch)?$/i;

function readTime(text: string): string | undefined {
  const match = TYPED.exec(text);
  if (match === null) return undefined;
  const [, hours, minutes = "00", bareH, half] = match;
  // A number alone says too little.
  if (match[2] === undefined && bareH === undefined && half === undefined) return undefined;
  let hour = Number(hours);
  if (half !== undefined) {
    if (hour < 1 || hour > 12) return undefined;
    hour = (hour % 12) + (/^(p|ch)/i.test(half) ? 12 : 0);
  }
  if (hour > 23 || Number(minutes) > 59) return undefined;
  return `${String(hour).padStart(2, "0")}:${minutes}`;
}

function parse(text: string, labels: CellLabels): ParsedText {
  const trimmed = text.normalize("NFKC").trim();
  if (trimmed === "") return { ok: true, value: "" };
  const time = readTime(trimmed);
  return time === undefined
    ? { ok: false, message: labels.invalidTime }
    : { ok: true, value: time };
}

const formatterOf = cached((key: string) => {
  const [locale = DEFAULT_LOCALE, hour12] = key.split("|");
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    // `hour12: false` can write midnight as 24:00.
    ...(hour12 === "true" ? { hourCycle: "h12" } : hour12 === "false" ? { hourCycle: "h23" } : {}),
    timeZone: "UTC",
  });
});

function show(value: string, column: GridColumnMeta | undefined): string {
  const { hour12 } = settingsOf<GridTimeSettings>(column);
  const formatter = formatterOf(`${column?.locale ?? DEFAULT_LOCALE}|${hour12}`);
  return formatter.format(new Date(minutesOf(value) * 60_000)).replace(/[\u202f\u00a0]/g, " ");
}

export const timeType: CellType = {
  valueKind: "text",
  parse: (text, _column, _source, labels) => parse(text, labels),
  format: (value, column) => (isTime(value) ? show(value, column) : plainText(value)),
  toText: plainText,
  validate: (value, column, labels) => {
    if (value === "" || value == null) return null;
    if (typeof value !== "string") return labels.invalidType("string", describeValue(value));
    if (!isTime(value)) return labels.invalidTime;
    const { min, max, step } = settingsOf<GridTimeSettings>(column);
    if (min !== undefined && value < min) return labels.tooEarly(show(min, column));
    if (max !== undefined && value > max) return labels.tooLate(show(max, column));
    const from = min === undefined ? 0 : minutesOf(min);
    if (step !== undefined && step > 0 && (minutesOf(value) - from) % step !== 0) {
      return labels.offStep(step);
    }
    return null;
  },
  empty: () => "",
  sortText: plainText,
  Editor: TimeCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: true,
};
