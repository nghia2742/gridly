import type { ComponentType, ReactNode } from "react";
import type { GridColumnMeta } from "../components/types.js";
import type { PreparedValue, TextParse } from "../editing/cellValue.js";
import type { GridLabels } from "../labels.js";
import type { CellLabels } from "./messages.js";

/** What filters and sorting compare: how the values of a type behave, not how they look. */
export type ValueKind = "text" | "number" | "date" | "datetime" | "list" | "boolean";

export type ParsedText = { ok: true; value: unknown } | { ok: false; message: string };

/** What a cell shows when its column has no `cell` renderer. */
export type CellFormat = (
  value: unknown,
  column: GridColumnMeta | undefined,
  labels: GridLabels,
) => ReactNode;

export interface CellTypeEditorProps {
  column: GridColumnMeta | undefined;
  initial: unknown;
  /** Checks a value, or with `parse` the text of one, against the type and the column. */
  prepare: (value: unknown, parse?: TextParse) => PreparedValue;
  /** Leaving the editor saves what is in it. */
  commitOnBlur: boolean;
  /** Opened by typing: what is typed replaces the old value. */
  replace: boolean;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
}

/**
 * Everything that sets one built-in cell type apart. A type is looked up with
 * `cellTypeOf`; editing, clipboard, CSV, the form and sorting all read it here.
 */
export interface CellType {
  valueKind: ValueKind;
  /** Reads typed, pasted or imported text. Absent: the text is the value. */
  parse?: (
    text: string,
    column: GridColumnMeta | undefined,
    source: TextParse,
    labels: CellLabels,
  ) => ParsedText;
  format: CellFormat;
  /** What copy and CSV export write. `parse` reads it back as the same value. */
  toText: (value: unknown, column: GridColumnMeta | undefined) => string;
  /** The default rule, for a column without its own `validate` or `schema`. */
  validate: (
    value: unknown,
    column: GridColumnMeta | undefined,
    labels: CellLabels,
  ) => string | null;
  /** What cut and Delete write. */
  empty: () => unknown;
  /** Whether two values are the same; absent: `Object.is`. */
  equals?: (a: unknown, b: unknown) => boolean;
  /** The text the type sorts by, compared by UTF-16 code units; absent: worked out from the values. */
  sortText?: (value: unknown, column: GridColumnMeta | undefined) => string;
  Editor: ComponentType<CellTypeEditorProps>;
  /** Typing on a cell opens its editor with what is typed. */
  opensByTyping: (column: GridColumnMeta | undefined) => boolean;
  /** Space flips the value of a cell without opening the editor. */
  togglesWithSpace: boolean;
  /**
   * Text left in such a cell is text `parse` could not read, so a form reports
   * it that way, whatever rules the column has.
   */
  textIsUnread: boolean;
}

/** The text of a value that needs no conversion. */
export function plainText(value: unknown): string {
  return value == null ? "" : String(value);
}
