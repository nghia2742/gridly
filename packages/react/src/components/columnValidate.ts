import { z } from "zod";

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
 * Default Zod-backed column validation for supported editors (GRID-016).
 *
 * Text editors accept strings; number editors accept numbers. A column can
 * pass its own Zod schema to override the default, or a plain validate
 * function. Invalid values are never committed.
 */
export function defaultColumnValidate(
  kind: "text" | "number",
  schema?: z.ZodTypeAny,
): EditorValidate {
  return (value: unknown) => {
    let result: { success: boolean; error?: { issues: { message: string }[] } };
    if (schema !== undefined) {
      result = schema.safeParse(value) as {
        success: boolean;
        error?: { issues: { message: string }[] };
      };
    } else if (kind === "number") {
      result = z.number().safeParse(value) as {
        success: boolean;
        error?: { issues: { message: string }[] };
      };
    } else {
      result = z.string().safeParse(value) as {
        success: boolean;
        error?: { issues: { message: string }[] };
      };
    }
    if (result.success) return null;
    const issue = result.error?.issues[0];
    return issue?.message ?? "Invalid value";
  };
}
