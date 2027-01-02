/**
 * Texts of the built-in cell types: validation messages and the few words their
 * cells and editors show. `labels.ts` offers them as the `cells` group. They are
 * apart from it because the CSV helpers need them without React.
 */
export const defaultCellLabels = {
  invalidValue: "Invalid value",
  /** An empty cell of a `required` column, and the tooltip of the `*` in its header. */
  required: "Required",
  invalidNumber: "Invalid number",
  tooManyDigits: "Too many digits for a number",
  ambiguousNumber: "Could be two different numbers",
  invalidBoolean: "Invalid boolean",
  /** A value of the wrong JavaScript type, such as text in a number cell. */
  invalidType: (expected: string, received: string) =>
    `Invalid input: expected ${expected}, received ${received}`,
  invalidOption: (values: readonly string[]) =>
    `Invalid option: expected one of ${values.join("|")}`,
  /** For the types with long lists: a searchable select and a multi-select. */
  unknownOption: (value: string) => `Not an option: ${value}`,
  invalidDate: "Invalid date",
  invalidDateTime: "Invalid date and time",
  /** A value of a `unique` column that several rows have. */
  duplicate: "Already used in another row",
  /** `01/02/2026` in a column without `dateOrder`. */
  ambiguousDate: "Ambiguous date: use YYYY-MM-DD",
  dateTimeWithZone: "Use a date and time without a time zone",
  invalidLink: "Invalid link",
  invalidEmail: "Invalid email address",
  invalidTime: "Invalid time",
  tooEarly: (min: string) => `Must be ${min} or later`,
  tooLate: (max: string) => `Must be ${max} or earlier`,
  offStep: (step: number) => `Must be in steps of ${step} minutes`,
  tooLong: (max: number) => `At most ${max} characters`,
  tooSmall: (min: string) => `Must be ${min} or more`,
  tooLarge: (max: string) => `Must be ${max} or less`,
  wrongDomain: (domains: string) => `Use an address at ${domains}`,
  /** The option that adds what was typed, with `allowNew`. */
  addOption: (value: string) => `Add “${value}”`,
  invalidFile: "Invalid file address",
  tooManyFiles: (max: number) => `At most ${max} files`,
  fileType: (name: string) => `${name}: this type of file is not accepted`,
  fileTooLarge: (name: string) => `${name} is too large`,
  uploadFailed: (name: string) => `${name} could not be uploaded`,
  uploading: (count: number) => (count === 1 ? "Uploading 1 file…" : `Uploading ${count} files…`),
  addFiles: "Add files",
  fileAddress: "Web address of a file",
  dropFiles: "Drop files here, or",
  openFile: "Open",
  downloadFile: "Download",
  closePreview: "Close preview",
  previousFile: "Previous",
  nextFile: "Next",
  noPreview: "This file has no preview. Open it or download it.",
  fileSizeLimit: (size: string) => `Up to ${size} each`,
  fileCountLimit: (max: number) => (max === 1 ? "1 file" : `Up to ${max} files`),
  removeFile: (name: string) => `Remove ${name}`,
  /** Saves the files and closes their editor. */
  done: "Done",
  invalidPhone: "Invalid phone number",
  invalidDuration: "Invalid duration",
  invalidRating: (max: number) => `Must be a whole number from 0 to ${max}`,
  /** Accessible name of a rating. */
  ratingOf: (value: number, max: number) => `${value} of ${max}`,
  /** Tooltip of a link and an email address. */
  openLink: "Ctrl+click or Ctrl+Enter to open",
  /** Placeholder of the search field of a list of options. */
  search: "Search…",
  /** Accessible name of the list of options. */
  options: "Options",
  noOptions: "No matches",
};

export type CellLabels = typeof defaultCellLabels;

/** What a value is, as validation messages name it. */
export function describeValue(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "number") return Number.isFinite(value) ? "number" : String(value);
  return typeof value === "object" ? (Array.isArray(value) ? "array" : "object") : typeof value;
}
