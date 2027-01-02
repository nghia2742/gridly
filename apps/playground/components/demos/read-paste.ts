/*
 * What a paste makes of one text in a column, checked as the grid checks it. The library does
 * not export this, so the docs page reads it from the built package.
 */
import type { GridColumnMeta } from "@niano/gridly";
// @ts-expect-error -- internal module of the built package, without types
import { prepareCellValue } from "../../../../packages/react/dist/editing/cellValue.js";
// @ts-expect-error -- internal module of the built package, without types
import { resolveColumns } from "../../../../packages/react/dist/columns/resolveColumns.js";

export type PasteResult = { ok: true; value: unknown } | { ok: false; message: string };

export function readPaste(column: GridColumnMeta, text: string): PasteResult {
  const [resolved] = (resolveColumns as (columns: GridColumnMeta[]) => GridColumnMeta[])([column]);
  const read = prepareCellValue as (...args: unknown[]) => PasteResult;
  return read(resolved, undefined, text, "paste");
}
