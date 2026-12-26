"use client";

import type { ReactNode } from "react";
import { CheckboxEditor, SelectEditor } from "../components/ChoiceEditors.js";
import { EditorCell } from "../components/EditorCell.js";
import { normalizeOptions } from "../editing/options.js";
import type { CellTypeEditorProps } from "./types.js";

/** Fits the editors to the props every cell type gets. */

const session = ({ initial, commitOnBlur, onCommit, onCancel }: CellTypeEditorProps) => ({
  initial,
  commitOnBlur,
  onCommit,
  onCancel,
});

export function TextCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="text"
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function NumberCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="number"
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function SelectCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <SelectEditor
      {...session(props)}
      prepare={(value) => props.prepare(value)}
      options={normalizeOptions(props.column?.options)}
    />
  );
}

export function CheckboxCellEditor(props: CellTypeEditorProps): ReactNode {
  return <CheckboxEditor {...session(props)} prepare={(value) => props.prepare(value)} />;
}
