import type { GridColumnMeta, GridPhoneSettings } from "../components/types.js";
import { PhoneCellEditor } from "./editors.js";
import { describeValue, type CellLabels } from "./messages.js";
import { settingsOf } from "./settings.js";
import { plainText, type CellType, type ParsedText } from "./types.js";

/**
 * Per country: calling code, the digit written before a national number, how many digits follow
 * it, and how national and international numbers are grouped.
 */
type Country = [
  dial: string,
  trunk: string,
  min: number,
  max: number,
  national?: string,
  international?: string,
];

const COUNTRIES: Record<string, Country> = {
  AU: ["61", "0", 9, 9, "#### ### ###", "### ### ###"],
  CA: ["1", "", 10, 10, "(###) ###-####", "### ### ####"],
  CN: ["86", "0", 10, 11],
  DE: ["49", "0", 6, 11],
  FR: ["33", "0", 9, 9, "## ## ## ## ##", "# ## ## ## ##"],
  GB: ["44", "0", 9, 10],
  ID: ["62", "0", 8, 12],
  IN: ["91", "0", 10, 10, "##### #####", "##### #####"],
  JP: ["81", "0", 9, 10],
  KR: ["82", "0", 8, 10],
  MY: ["60", "0", 8, 10],
  PH: ["63", "0", 8, 10],
  SG: ["65", "", 8, 8, "#### ####", "#### ####"],
  TH: ["66", "0", 8, 9],
  US: ["1", "", 10, 10, "(###) ###-####", "### ### ####"],
  VN: ["84", "0", 9, 9, "#### ### ###", "### ### ###"],
};

/** Where mobile numbers have no digit in front: it is kept only when written. */
const OPTIONAL_TRUNK = new Set(["CN", "IN"]);

interface Phone {
  /** The digits after the country code of `country`; undefined for any other number. */
  national?: string;
  /** What a cell holds. */
  value: string;
}

function read(text: string, settings: Partial<GridPhoneSettings>): Phone | undefined {
  const compact = text.normalize("NFKC").replace(/[\s().\-\u2010-\u2015]/g, "");
  if (!/^\+?\d+$/.test(compact)) return undefined;
  const code = settings.country?.toUpperCase() ?? "";
  const country = COUNTRIES[code];
  const digits = compact.replace("+", "");
  const international =
    compact.startsWith("+") || (country !== undefined && digits.startsWith("00"));
  const fits = (length: number) => length >= 3 && length <= 15;
  if (country === undefined) return fits(digits.length) ? { value: compact } : undefined;
  const [dial, trunk, min, max] = country;
  let national: string;
  if (international) {
    const rest = compact.startsWith("+") ? digits : digits.slice(2);
    // A number of another country.
    if (!rest.startsWith(dial)) return fits(rest.length) ? { value: `+${rest}` } : undefined;
    national = rest.slice(dial.length);
    if (trunk !== "" && national.startsWith(trunk)) national = national.slice(trunk.length);
  } else if (trunk !== "" && digits.startsWith(trunk)) {
    national = digits.slice(trunk.length);
  } else if (digits.length > max && digits.startsWith(dial)) {
    // "84901234567": the country code without its "+".
    national = digits.slice(dial.length);
  } else {
    // A spreadsheet drops the 0 in front of a number.
    national = digits;
  }
  if (national.length < min || national.length > max) return undefined;
  const front =
    OPTIONAL_TRUNK.has(code) && (international || !digits.startsWith(trunk)) ? "" : trunk;
  const value = settings.store === "international" ? `+${dial}${national}` : `${front}${national}`;
  return { national, value };
}

/** Fills each `#` with a digit; undefined when their counts differ. */
function fill(pattern: string, digits: string): string | undefined {
  if (pattern.split("#").length - 1 !== digits.length) return undefined;
  let next = 0;
  return pattern.replace(/#/g, () => digits[next++] ?? "");
}

function show(value: string, column: GridColumnMeta | undefined): string {
  const settings = settingsOf<GridPhoneSettings>(column);
  const country = COUNTRIES[settings.country?.toUpperCase() ?? ""];
  const phone = read(value, settings);
  const national = phone?.national;
  if (national === undefined || country === undefined) return value;
  const [dial, trunk, , , local, abroad] = country;
  const format = settings.format ?? "national";
  if (format === "international") {
    return `+${dial} ${(abroad !== undefined && fill(abroad, national)) || national}`;
  }
  // With `store: "international"` the front digit is the country's usual one.
  const usual = OPTIONAL_TRUNK.has(settings.country?.toUpperCase() ?? "") ? "" : trunk;
  const whole = settings.store === "international" ? `${usual}${national}` : phone!.value;
  const pattern = format === "national" ? local : format;
  return (pattern !== undefined && fill(pattern, whole)) || whole;
}

function parse(text: string, column: GridColumnMeta | undefined, labels: CellLabels): ParsedText {
  if (text.trim() === "") return { ok: true, value: "" };
  const phone = read(text, settingsOf<GridPhoneSettings>(column));
  return phone === undefined
    ? { ok: false, message: labels.invalidPhone }
    : { ok: true, value: phone.value };
}

export const phoneType: CellType = {
  valueKind: "text",
  parse: (text, column, _source, labels) => parse(text, column, labels),
  format: (value, column) => (typeof value === "string" ? show(value, column) : plainText(value)),
  // As shown, so that a spreadsheet keeps the leading 0, unless that would read back differently.
  toText: (value, column) => {
    if (typeof value !== "string") return plainText(value);
    const shown = show(value, column);
    return read(shown, settingsOf<GridPhoneSettings>(column))?.value === value ? shown : value;
  },
  validate: (value, column, labels) => {
    if (value === "" || value == null) return null;
    if (typeof value !== "string") return labels.invalidType("string", describeValue(value));
    return read(value, settingsOf<GridPhoneSettings>(column)) === undefined
      ? labels.invalidPhone
      : null;
  },
  empty: () => "",
  sortText: plainText,
  Editor: PhoneCellEditor,
  opensByTyping: () => true,
  togglesWithSpace: false,
  textIsUnread: true,
};
