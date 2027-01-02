import type { CSSProperties, ReactNode } from "react";
import type { GridColumnMeta, GridRatingSettings } from "../components/types.js";
import { RatingCellEditor } from "./editors.js";
import { describeValue, type CellLabels } from "./messages.js";
import { settingsOf } from "./settings.js";
import { plainText, type CellType, type ParsedText } from "./types.js";

const ICONS = { star: "★", heart: "♥", flag: "⚑" };

export function ratingLook(column: GridColumnMeta | undefined) {
  const { max = 5, icon = "star", color } = settingsOf<GridRatingSettings>(column);
  return {
    max,
    icon: ICONS[icon],
    style: color === undefined ? undefined : ({ "--gridly-rating-fill": color } as CSSProperties),
  };
}

export const MOST_DRAWN = 10;

const isRating = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

/** `4`, `4/5` and `★★★★☆`. */
function parse(text: string, column: GridColumnMeta | undefined, labels: CellLabels): ParsedText {
  const trimmed = text.normalize("NFKC").trim();
  if (trimmed === "") return { ok: true, value: "" };
  const { max } = ratingLook(column);
  const of = /^(\d+)(?:\s*\/\s*(\d+))?$/.exec(trimmed);
  const drawn = /^([★⭐♥❤⚑]️?)+[☆♡⚐]*$/u.test(trimmed)
    ? trimmed.match(/[★⭐♥❤⚑]/gu)?.length
    : undefined;
  const value =
    of !== null && (of[2] === undefined || Number(of[2]) === max) ? Number(of[1]) : drawn;
  return isRating(value, max)
    ? { ok: true, value }
    : { ok: false, message: labels.invalidRating(max) };
}

function show(value: unknown, column: GridColumnMeta | undefined, labels: CellLabels): ReactNode {
  const { max, icon, style } = ratingLook(column);
  // The average of the totals row is rarely whole.
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > max) {
    return plainText(value);
  }
  const full = Math.round(value);
  // Too many to draw.
  if (max > MOST_DRAWN) return `${icon} ${Math.round(value * 10) / 10}/${max}`;
  return (
    <span
      className="gridly-rating"
      role="img"
      aria-label={labels.ratingOf(Math.round(value * 10) / 10, max)}
      style={style}
    >
      <span className="gridly-rating-full">{icon.repeat(full)}</span>
      <span className="gridly-rating-rest">{icon.repeat(Math.max(0, max - full))}</span>
    </span>
  );
}

/** A whole number from 0 to `max`, shown as that many stars. */
export const ratingType: CellType = {
  valueKind: "number",
  parse: (text, column, _source, labels) => parse(text, column, labels),
  format: (value, column, labels) => show(value, column, labels.cells),
  toText: plainText,
  validate: (value, column, labels) => {
    if (value === "" || value == null) return null;
    const { max } = ratingLook(column);
    if (isRating(value, max)) return null;
    return typeof value === "number" || typeof value === "string"
      ? labels.invalidRating(max)
      : labels.invalidType("number", describeValue(value));
  },
  empty: () => "",
  Editor: RatingCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: true,
};
