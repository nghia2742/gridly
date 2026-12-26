"use client";

import type { ReactNode } from "react";
import { prepareCellValue } from "../editing/cellValue.js";
import { normalizeOptions } from "../editing/options.js";
import { CheckboxEditor, SelectEditor } from "./ChoiceEditors.js";
import { cellKind } from "./columnValidate.js";
import { EditorCell } from "./EditorCell.js";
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
export function CellEditor({
  column,
  row,
  initial,
  kindValue,
  replace,
  ...shared
}: CellEditorProps): ReactNode {
  const kind = cellKind(column, kindValue);
  if (kind === "select" || kind === "checkbox") {
    const choiceProps = {
      ...shared,
      initial,
      prepare: (value: unknown) => prepareCellValue(column, kindValue, value, undefined, row),
    };
    return kind === "select" ? (
      <SelectEditor {...choiceProps} options={normalizeOptions(column?.options)} />
    ) : (
      <CheckboxEditor {...choiceProps} />
    );
  }
  return (
    <EditorCell
      {...shared}
      initial={initial}
      kind={kind}
      prepare={(raw) => prepareCellValue(column, kindValue, raw, "editor", row)}
      replace={replace}
    />
  );
}
