import type { GridNumberFormat } from "../components/types.js";

/** Used when a column declares no `locale`; fixed, so that server and browser agree. */
export const DEFAULT_LOCALE = "en-US";

/** Makes a function remember its results by a text key: `Intl` objects are slow to create. */
export function cached<T>(create: (key: string) => T): (key: string) => T {
  const results = new Map<string, T>();
  return (key) => {
    let result = results.get(key);
    if (result === undefined) {
      result = create(key);
      results.set(key, result);
    }
    return result;
  };
}

interface Separators {
  decimal: string;
  /** Pattern of the whole part, with or without group separators. */
  whole: string;
  /** The locale's own digits, 0 to 9. */
  digits: string[];
}

const escaped = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&");

const separatorsOf = cached((locale: string): Separators => {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345678.5);
  const groups = parts.filter((part) => part.type === "integer");
  const separator = parts.find((part) => part.type === "group")?.value;
  const digits = [...new Intl.NumberFormat(locale, { useGrouping: false }).format(9876543210)];
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? ".";
  let whole = "\\d+";
  if (separator !== undefined) {
    const group = /\s/.test(separator)
      ? "\\s"
      : /['’]/.test(separator)
        ? "['’]"
        : escaped(separator);
    // Groups of two in India, of three elsewhere; the last one always has three.
    const size = groups.at(-2)?.value.length ?? 3;
    // Not after a leading 0: "0,200" is a decimal in another notation, not 200.
    whole = `[1-9]\\d{0,${size - 1}}(?:${group}\\d{${size}})*${group}\\d{3}|\\d+`;
  }
  return { decimal, whole, digits: digits.reverse() };
});

const numberPattern = cached((locale: string) => {
  const { decimal, whole } = separatorsOf(locale);
  return new RegExp(`^(?=.*\\d)(${whole})?(?:${escaped(decimal)}(\\d*))?$`);
});

/** What may stand next to an amount: the symbol of the currency, here and in English, or its code. */
const currencyMarks = cached((key: string): string[] => {
  const [locale = DEFAULT_LOCALE, currency = ""] = key.split("|");
  const marks = [locale, DEFAULT_LOCALE].flatMap((tag) =>
    (["symbol", "narrowSymbol", "code"] as const).map(
      (currencyDisplay) =>
        new Intl.NumberFormat(tag, { style: "currency", currency, currencyDisplay })
          .formatToParts(0)
          .find((part) => part.type === "currency")?.value ?? currency,
    ),
  );
  // The dong is often written with a plain "đ".
  if (currency === "VND") marks.push("đ", "vnđ");
  return [...new Set(marks.map((mark) => mark.normalize("NFKC").toLowerCase()))].sort(
    (a, b) => b.length - a.length,
  );
});

/** Reads a number written the way the column shows it; undefined when the text is not one. */
export function parseFormattedNumber(
  text: string,
  format: GridNumberFormat,
  locale: string = DEFAULT_LOCALE,
  /** Typed in the editor, where "45" means 45%. Elsewhere it is the number 45. */
  typed = false,
): number | undefined {
  const { digits } = separatorsOf(locale);
  let rest = Array.from(text.normalize("NFKC"), (char) => {
    const digit = digits.indexOf(char);
    return digit === -1 ? char : String(digit);
  })
    .join("")
    .replace(/[\u200e\u200f\u061c]/g, "")
    .replace(/\u2212/g, "-")
    .replace(/٪/g, "%")
    .toLowerCase()
    .trim();
  const marks =
    format.style === "currency"
      ? currencyMarks(`${locale}|${format.currency}`)
      : format.style === "percent"
        ? ["%"]
        : [];
  let sign: "" | "-" | undefined;
  let marked = false;
  // The sign, the brackets of a negative amount and the symbol come in any order.
  for (;;) {
    const mark = marked
      ? undefined
      : marks.find((entry) => rest.startsWith(entry) || rest.endsWith(entry));
    if (mark !== undefined) {
      rest = rest.startsWith(mark) ? rest.slice(mark.length) : rest.slice(0, -mark.length);
      marked = true;
    } else if (sign === undefined && /^\(.*\)$/s.test(rest)) {
      sign = "-";
      rest = rest.slice(1, -1);
    } else if (sign === undefined && /^[-+]/.test(rest)) {
      sign = rest.startsWith("-") ? "-" : "";
      rest = rest.slice(1);
    } else if (sign === undefined && rest.endsWith("-")) {
      sign = "-";
      rest = rest.slice(0, -1);
    } else break;
    rest = rest.trim();
  }
  const match = numberPattern(locale).exec(rest);
  if (match === null) return undefined;
  const [, whole = "0", fraction = "0"] = match;
  // Shifting the exponent is exact, dividing by 100 is not always.
  const exponent = format.style === "percent" && (marked || typed) ? -2 : 0;
  const value = Number(
    `${sign ?? ""}${whole.replace(/\D/g, "")}.${fraction || "0"}e${String(exponent)}`,
  );
  return Number.isFinite(value) ? value : undefined;
}

/** Every digit of a number, without groups or exponent, multiplied by 10 to the power of `shift`. */
function plainDecimal(value: number, decimal: string, shift = 0): string {
  const [mantissa = "0", exponent = "0"] = String(Math.abs(value)).split("e");
  const [whole = "0", fraction = ""] = mantissa.split(".");
  let digits = whole + fraction;
  let point = whole.length + Number(exponent) + shift;
  if (point <= 0) {
    digits = "0".repeat(1 - point) + digits;
    point = 1;
  }
  digits = digits.padEnd(point, "0");
  const before = digits.slice(0, point).replace(/^0+(?=\d)/, "");
  const after = digits.slice(point).replace(/0+$/, "");
  return `${value < 0 ? "-" : ""}${before}${after === "" ? "" : decimal + after}`;
}

/** The stored number with the decimal separator of the locale, for copy and CSV. */
export function numberToText(value: number, locale: string = DEFAULT_LOCALE): string {
  const { decimal } = separatorsOf(locale);
  const text = String(value);
  // Most numbers need no more, and find reads every one of a column.
  if (/e/.test(text)) return plainDecimal(value, decimal);
  return decimal === "." ? text : text.replace(".", decimal);
}

/** What the editor starts with: every digit, and a percentage as one. */
export function numberToEditText(
  value: number,
  format: GridNumberFormat,
  locale: string = DEFAULT_LOCALE,
): string {
  const { decimal } = separatorsOf(locale);
  return format.style === "percent"
    ? `${plainDecimal(value, decimal, 2)}%`
    : plainDecimal(value, decimal);
}

const formatterOf = cached((key: string) => {
  const { locale, ...format } = JSON.parse(key) as GridNumberFormat & { locale: string };
  const digits =
    format.decimals === undefined
      ? format.style === "percent"
        ? { maximumFractionDigits: 2 }
        : {}
      : { minimumFractionDigits: format.decimals, maximumFractionDigits: format.decimals };
  return new Intl.NumberFormat(locale, {
    style: format.style,
    ...(format.style === "currency" ? { currency: format.currency } : {}),
    ...digits,
  });
});

/** `formatNumber` for many numbers of one column: what they share is looked up once. */
export function numberFormatter(
  format: GridNumberFormat,
  locale: string = DEFAULT_LOCALE,
): (value: number) => string {
  const formatter = formatterOf(JSON.stringify({ locale, ...format }));
  // Node and browsers can ship different ICU versions, which disagree on the kind of space.
  return (value) => formatter.format(value).replace(/\u202f/g, "\u00a0");
}

export function formatNumber(value: number, format: GridNumberFormat, locale?: string): string {
  return numberFormatter(format, locale)(value);
}

/** Whether text starts with a 0 that a number would drop, as in the phone number "0901234567". */
export const hasLeadingZero = (text: string): boolean => /^[^\d.,]*0\d/.test(text);

const significant = (text: string) => text.replace(/\D/g, "").replace(/^0+|0+$/g, "");

/** Whether a number cannot hold every digit of the text, as with 9007199254740993. */
export function losesDigits(text: string, value: number): boolean {
  // The digits of an exponent, as in 1.5e-16, are no digits of the number.
  const digits = significant(text.replace(/e[+-]?\d+(?=\D*$)/i, ""));
  // Up to 15 digits always come back as they went in.
  return digits.length > 15 && digits !== significant(plainDecimal(value, "."));
}

/**
 * For text pasted into one column: says which values could mean another number. When one of
 * them only reads in the other notation, such as "1,234.50" in a Vietnamese column, "1.234" may
 * be in that notation too.
 */
export function notationDoubt(
  texts: readonly string[],
  format: GridNumberFormat,
  locale: string = DEFAULT_LOCALE,
): (text: string) => boolean {
  const other = otherNotation(locale);
  const mixed = texts.some(
    (text) =>
      parseFormattedNumber(text, format, locale) === undefined &&
      parseFormattedNumber(text, format, other) !== undefined,
  );
  if (mixed) return (text) => readsTwoWays(text, format, locale);
  if (!wholeCurrency(format)) return () => false;
  // "250,000" đồng is hardly 250: a currency without decimals puts three digits in doubt.
  const { decimal } = separatorsOf(locale);
  const threeDecimals = new RegExp(`\\${decimal}\\d{3}(?!\\d)`);
  return (text) => threeDecimals.test(text) && readsTwoWays(text, format, locale);
}

const wholeCurrency = (format: GridNumberFormat) =>
  format.style === "currency" &&
  new Intl.NumberFormat(DEFAULT_LOCALE, {
    style: "currency",
    currency: format.currency,
  }).resolvedOptions().maximumFractionDigits === 0;

const otherNotation = (locale: string) =>
  separatorsOf(locale).decimal === "," ? DEFAULT_LOCALE : "de-DE";

/** Whether the text is one number in the locale's notation and another in the other one. */
export function readsTwoWays(
  text: string,
  format: GridNumberFormat,
  locale: string = DEFAULT_LOCALE,
): boolean {
  const here = parseFormattedNumber(text, format, locale);
  const there = parseFormattedNumber(text, format, otherNotation(locale));
  return here !== undefined && there !== undefined && here !== there;
}
