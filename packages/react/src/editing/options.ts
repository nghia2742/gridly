import type { GridSelectOption } from "../components/types.js";

/** A choice of a select column with its label spelled out. */
export interface NormalizedOption {
  value: string | number;
  label: string;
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
      ? { value: option.value, label: option.label ?? String(option.value) }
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
 * as it is, for validation to reject. Empty text means no choice.
 */
export function parseOption(options: readonly NormalizedOption[], text: string): unknown {
  const trimmed = text.trim();
  if (trimmed === "") return "";
  const exact =
    options.find((option) => String(option.value) === trimmed) ??
    options.find((option) => option.label === trimmed);
  if (exact !== undefined) return exact.value;
  const lower = trimmed.toLowerCase();
  const loose = options.find(
    (option) =>
      String(option.value).toLowerCase() === lower || option.label.toLowerCase() === lower,
  );
  return loose !== undefined ? loose.value : text;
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
