import type { GridSelectOption } from "../components/types.js";

/** A choice of a select column with its label spelled out. */
export interface NormalizedOption {
  value: string | number;
  label: string;
  color?: string;
  /** For a person: the picture, and whether the name is left out. */
  face?: { name: string; image?: string | undefined; only: boolean } | undefined;
  /** More text a search finds the option by. */
  keywords?: string | undefined;
}

/** Every cell of a column asks for its options, so a long list is spelled out only once. */
const normalized = new WeakMap<readonly GridSelectOption[], readonly NormalizedOption[]>();

export function normalizeOptions(
  options: readonly GridSelectOption[] | undefined,
): readonly NormalizedOption[] {
  if (options === undefined) return [];
  const known = normalized.get(options);
  if (known?.length === options.length) return known;
  const result = options.map((option) =>
    typeof option === "object"
      ? {
          value: option.value,
          label: option.label ?? String(option.value),
          ...(option.color === undefined ? {} : { color: option.color }),
          ...("face" in option ? { face: option.face as NormalizedOption["face"] } : {}),
          ...("keywords" in option ? { keywords: option.keywords as string | undefined } : {}),
        }
      : { value: option, label: String(option) },
  );
  normalized.set(options, result);
  return result;
}

/** The label shown for a cell value; the value itself when no option has it. */
export function optionLabel(options: readonly NormalizedOption[], value: unknown): string {
  const found = options.find((option) => option.value === value);
  if (found !== undefined) return found.label;
  return value == null ? "" : String(value);
}

/**
 * Reads pasted or imported text as an option value: the text of a value, else a
 * label, else either without regard to case. Text that matches nothing comes back
 * as it is, for validation to reject. Empty text means no choice. With `labelsFirst` a label
 * goes before a value, for text made from what the cells show.
 */
export function parseOption(
  options: readonly NormalizedOption[],
  text: string,
  labelsFirst = false,
): unknown {
  const trimmed = text.trim();
  if (trimmed === "") return "";
  const byValue = (option: NormalizedOption) => String(option.value);
  const byLabel = (option: NormalizedOption) => option.label;
  const readers = labelsFirst ? [byLabel, byValue] : [byValue, byLabel];
  // The same letters can come composed or not, and with other spaces.
  const plain = (name: string) => name.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
  const lower = plain(trimmed);
  const found =
    readers.map((read) => options.find((option) => read(option) === trimmed)).find(Boolean) ??
    options.find((option) => readers.some((read) => plain(read(option)) === lower));
  return found !== undefined ? found.value : text;
}

const TRUE_TEXT = new Set(["true", "1", "yes", "y", "checked"]);
const FALSE_TEXT = new Set(["false", "0", "no", "n", "unchecked", ""]);

/** Reads pasted or imported text as a boolean, or undefined when it is not one. Empty means false. */
export function parseBoolean(text: string): boolean | undefined {
  const lower = text.trim().toLowerCase();
  if (TRUE_TEXT.has(lower)) return true;
  if (FALSE_TEXT.has(lower)) return false;
  return undefined;
}

/** Whether two multi-select values hold the same choices. Their order means nothing. */
export function sameChoices(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  const inA = new Set<unknown>(a);
  const inB = new Set<unknown>(b);
  return inA.size === inB.size && b.every((value) => inA.has(value));
}
