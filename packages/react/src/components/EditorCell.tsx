"use client";

import { useForm } from "react-hook-form";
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
}

/**
 * Active-cell editor mounted only for the editing cell (GRID-015).
 *
 * One React Hook Form instance per active editor session; no form instance is
 * created for any other cell. Enter commits, Escape cancels, Tab commits and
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
}: EditorCellProps) {
  const { register, handleSubmit, getValues } = useForm<{ value: string }>({
    defaultValues: { value: replace || initial == null ? "" : String(initial) },
  });

  const labels = useLabels().editor;
  const committed = useRef(false);
  const touched = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const field = register("value", {
    onChange: () => {
      touched.current = true;
      setError(null);
    },
  });

  const commit = handleSubmit((data) => {
    if (committed.current) return;
    const prepared = prepare(data.value);
    if (!prepared.ok) {
      setError(prepared.message);
      return;
    }
    committed.current = true;
    onCommit(prepared.value);
  });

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
    const raw = getValues("value");
    if (replace && !touched.current) {
      onCancel();
      return;
    }
    if (raw === (initial == null ? "" : String(initial))) {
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
        {...field}
        className="gridly-editor-input"
        // In a form a number cell can hold invalid text, which type="number" would
        // hide; it would also drop invalid text the user is typing.
        type={
          kind === "number" && !commitOnBlur && (initial == null || typeof initial === "number")
            ? "number"
            : "text"
        }
        inputMode={kind === "number" ? "decimal" : undefined}
        autoFocus
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        aria-label={labels.cellEditor}
        aria-invalid={error !== null}
      />
      {error !== null ? <EditorError message={error} /> : null}
    </form>
  );
}
