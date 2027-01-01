"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import { EDITOR_STYLE, EditorError } from "./EditorError.js";
import type { PreparedValue } from "../editing/cellValue.js";
import { useLabels } from "../labels.js";
import { isImeKey } from "../editing/ime.js";

export type EditorKind = "text" | "number";

export interface EditorCellProps {
  initial: unknown;
  kind: EditorKind;
  /** Parses and validates the typed text. */
  prepare: (raw: string) => PreparedValue;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  /** Leaving the editor saves the typed value, valid or not, instead of cancelling. */
  commitOnBlur?: boolean;
  /**
   * The editor was opened by typing: it starts empty, the typed text (or the
   * IME composition) replaces the old value, and leaving it untouched changes
   * nothing even with `commitOnBlur`.
   */
  replace?: boolean;
  /** The text to start with, when it is not simply the value as text. */
  initialText?: string;
  /** The browser's own date field. It reports half a date as an empty text. */
  dateInput?: "date" | "datetime-local" | "time" | undefined;
  inputMode?: "decimal" | "url" | "email" | "tel";
}

/**
 * Active-cell editor mounted only for the editing cell (GRID-015).
 *
 * The text lives in the input itself; only the error is React state. Enter commits, Escape cancels, Tab commits and
 * closes, blur cancels (restores the original value) unless `commitOnBlur`
 * saves the value as it is.
 */
export function EditorCell({
  initial,
  kind,
  prepare,
  onCommit,
  onCancel,
  commitOnBlur = false,
  replace = false,
  initialText = initial == null ? "" : String(initial),
  dateInput,
  inputMode = kind === "number" ? "decimal" : undefined,
}: EditorCellProps) {
  const labels = useLabels();
  const committed = useRef(false);
  const touched = useRef(false);
  const [error, setError] = useState<string | null>(null);
  // The input is uncontrolled: its text is read when it is saved, and new data
  // arriving while the cell is edited does not replace what is being typed.
  const [startText] = useState(replace ? "" : initialText);
  const input = useRef<HTMLInputElement>(null);
  const text = () => input.current!.value;
  /** Half a date was typed, which the browser hides from the value. */
  const isHalfDate = () => dateInput !== undefined && input.current?.validity.badInput === true;

  const halfDateMessage = {
    date: labels.cells.invalidDate,
    "datetime-local": labels.cells.invalidDateTime,
    time: labels.cells.invalidTime,
  };

  const commit = () => {
    if (committed.current) return;
    if (isHalfDate()) {
      setError(halfDateMessage[dateInput!]);
      return;
    }
    // A letter opens a date field too, but leaves it empty.
    if (dateInput !== undefined && replace && !touched.current) {
      committed.current = true;
      onCancel();
      return;
    }
    const prepared = prepare(text());
    if (!prepared.ok) {
      setError(prepared.message);
      return;
    }
    committed.current = true;
    // Text kept as it was pasted stays text when it is only looked at.
    const untouched = typeof initial === "string" && text() === initialText;
    onCommit(untouched && typeof prepared.value !== "string" ? initial : prepared.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter confirms and Escape cancels the IME composition, not the cell.
    if (isImeKey(event.nativeEvent)) return;
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      if (committed.current) return;
      committed.current = true;
      onCancel();
      return;
    }
  };

  const handleBlur = () => {
    if (committed.current) return;
    committed.current = true;
    if (!commitOnBlur) {
      onCancel();
      return;
    }
    const raw = text();
    if ((replace && !touched.current) || isHalfDate()) {
      onCancel();
      return;
    }
    if (raw === initialText) {
      onCancel();
      return;
    }
    const prepared = prepare(raw);
    onCommit(prepared.value);
  };

  return (
    <form
      className="gridly-editor-form"
      data-gridly-editor=""
      style={EDITOR_STYLE}
      onKeyDown={(event) => event.stopPropagation()}
      onSubmit={(event) => event.preventDefault()}
    >
      <input
        ref={input}
        defaultValue={startText}
        onChange={() => {
          touched.current = true;
          setError(null);
        }}
        className="gridly-editor-input"
        // In a form a number cell can hold invalid text, which type="number" would
        // hide; it would also drop invalid text the user is typing.
        type={
          dateInput ??
          (kind === "number" && !commitOnBlur && (initial == null || typeof initial === "number")
            ? "number"
            : "text")
        }
        // Keeps the year at the four digits a stored date has.
        max={
          dateInput &&
          { date: "9999-12-31", "datetime-local": "9999-12-31T23:59", time: undefined }[dateInput]
        }
        inputMode={inputMode}
        autoFocus
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        aria-label={labels.editor.cellEditor}
        aria-invalid={error !== null}
      />
      {error !== null ? <EditorError message={error} /> : null}
    </form>
  );
}
