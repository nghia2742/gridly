"use client";

import type { ReactNode } from "react";
import { cellTypeOf } from "../cellTypes/index.js";
import { prepareCellValue } from "../editing/cellValue.js";
import { useLabels } from "../labels.js";
import type { GridColumnMeta } from "./types.js";

export interface CellEditorProps {
  column: GridColumnMeta | undefined;
  /** Data of the row being edited, for validation that reads other cells. */
  row: unknown;
  initial: unknown;
  /** The value the cell's kind is inferred from. */
  kindValue: unknown;
  /** Leaving the editor saves what is in it. */
  commitOnBlur: boolean;
  /** Opened by typing: what is typed replaces the old value. */
  replace: boolean;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
}

/** The built-in editor of a cell, chosen by the kind of the cell. */
export function CellEditor({ column, row, kindValue, ...props }: CellEditorProps): ReactNode {
  const labels = useLabels().cells;
  const { Editor } = cellTypeOf(column, kindValue);
  return (
    <Editor
      {...props}
      column={column}
      prepare={(value, parse) => prepareCellValue(column, kindValue, value, parse, row, labels)}
    />
  );
}
