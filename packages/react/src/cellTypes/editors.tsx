"use client";

import type { ReactNode } from "react";
import { CheckboxEditor, RatingEditor, SelectEditor } from "../components/ChoiceEditors.js";
import { EditorCell } from "../components/EditorCell.js";
import { FileEditor } from "../components/FileEditor.js";
import { LongTextEditor } from "../components/LongTextEditor.js";
import { OptionListEditor } from "../components/OptionListEditor.js";
import { normalizeOptions } from "../editing/options.js";
import { isDate, isDateTime } from "./dateText.js";
import { showDuration } from "./duration.js";
import { numberToEditText } from "./numberFormat.js";
import { ratingLook } from "./rating.js";
import { isTime } from "./time.js";
import { settingsOf } from "./settings.js";
import type { GridChoiceSettings, GridFileSettings } from "../components/types.js";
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

export function LinkCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="text"
      inputMode="url"
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function EmailCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="text"
      inputMode="email"
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function LongTextCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <LongTextEditor
      {...session(props)}
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function NumberCellEditor(props: CellTypeEditorProps): ReactNode {
  const { initial, column, prepare, replace } = props;
  const formatted =
    column?.format !== undefined && typeof initial === "number" && Number.isFinite(initial)
      ? { initialText: numberToEditText(initial, column.format, column.locale) }
      : {};
  return (
    <EditorCell
      {...session(props)}
      {...formatted}
      // A formatted number is read as text: "45%", or "1.200,50" in another language.
      kind={column?.format === undefined ? "number" : "text"}
      inputMode="decimal"
      prepare={(text) => prepare(text, "editor")}
      replace={replace}
    />
  );
}

/**
 * The browser's date field shows only real dates. Text a form kept because it is
 * not one opens as text, so it can be read and corrected.
 */
function dateInput(
  { initial }: CellTypeEditorProps,
  isValid: (value: unknown) => boolean,
  type: "date" | "datetime-local" | "time",
) {
  return initial == null || initial === "" || isValid(initial) ? type : undefined;
}

export function DateCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="text"
      dateInput={dateInput(props, isDate, "date")}
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function DateTimeCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="text"
      dateInput={dateInput(props, isDateTime, "datetime-local")}
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function TimeCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="text"
      dateInput={dateInput(props, isTime, "time")}
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function PhoneCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <EditorCell
      {...session(props)}
      kind="text"
      inputMode="tel"
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function DurationCellEditor(props: CellTypeEditorProps): ReactNode {
  const { initial, column } = props;
  return (
    <EditorCell
      {...session(props)}
      {...(typeof initial === "number" ? { initialText: showDuration(initial, column) } : {})}
      kind="text"
      prepare={(text) => props.prepare(text, "editor")}
      replace={props.replace}
    />
  );
}

export function RatingCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <RatingEditor
      {...session(props)}
      {...ratingLook(props.column)}
      prepare={(value) => props.prepare(value)}
    />
  );
}

export function FileCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <FileEditor
      {...session(props)}
      settings={settingsOf<GridFileSettings>(props.column)}
      prepare={(value) => props.prepare(value)}
    />
  );
}

export function SelectCellEditor(props: CellTypeEditorProps): ReactNode {
  const options = normalizeOptions(props.column?.options);
  const prepare = (value: unknown) => props.prepare(value);
  return props.column?.searchable === true ? (
    <OptionListEditor
      {...session(props)}
      options={options}
      allowNew={settingsOf<GridChoiceSettings>(props.column).allowNew === true}
      prepare={prepare}
    />
  ) : (
    <SelectEditor {...session(props)} options={options} prepare={prepare} />
  );
}

export function MultiSelectCellEditor(props: CellTypeEditorProps): ReactNode {
  return (
    <OptionListEditor
      {...session(props)}
      multiple
      allowNew={settingsOf<GridChoiceSettings>(props.column).allowNew === true}
      options={normalizeOptions(props.column?.options)}
      prepare={(value) => props.prepare(value)}
    />
  );
}

export function CheckboxCellEditor(props: CellTypeEditorProps): ReactNode {
  return <CheckboxEditor {...session(props)} prepare={(value) => props.prepare(value)} />;
}
