import type { GridColumnSchema } from "./types.js";

export type EditorValidate = (value: unknown) => string | null;

/**
 * Value kind of a cell: the column's `editor`, or else inferred from the
 * cell's current value. Editing, cut and paste share it so they agree.
 */
export function cellKind(
  column: { editor?: "text" | "number" | undefined } | undefined,
  currentValue: unknown,
): "text" | "number" {
  return column?.editor ?? (typeof currentValue === "number" ? "number" : "text");
}

/**
 * Default column validation for the built-in editors (GRID-016).
 *
 * Text editors accept strings; number editors accept finite numbers. A column
 * can pass a `schema` (anything with Zod's `safeParse` shape) to override the
 * default, or a plain validate function. Invalid values are never committed.
 * Gridly does not import Zod: the default messages match Zod 4's.
 */
export function defaultColumnValidate(
  kind: "text" | "number",
  schema?: GridColumnSchema,
): EditorValidate {
  return (value: unknown) => {
    if (schema !== undefined) {
      const result = schema.safeParse(value);
      if (result.success) return null;
      return result.error?.issues[0]?.message ?? "Invalid value";
    }
    if (kind === "number") {
      if (typeof value === "number" && Number.isFinite(value)) return null;
      return `Invalid input: expected number, received ${describe(value)}`;
    }
    if (typeof value === "string") return null;
    return `Invalid input: expected string, received ${describe(value)}`;
  };
}

function describe(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "number") return Number.isFinite(value) ? "number" : String(value);
  return typeof value === "object" ? (Array.isArray(value) ? "array" : "object") : typeof value;
}
