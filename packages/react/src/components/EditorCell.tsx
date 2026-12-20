"use client";

import { useForm } from "react-hook-form";
import { useState, useRef, type KeyboardEvent } from "react";
import { EDITOR_STYLE, EditorError } from "./EditorError.js";
import type { PreparedValue } from "../editing/cellValue.js";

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
}: EditorCellProps) {
  const { register, handleSubmit, getValues } = useForm<{ value: string }>({
    defaultValues: { value: initial == null ? "" : String(initial) },
  });

  const committed = useRef(false);
  const [error, setError] = useState<string | null>(null);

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
        {...register("value", { onChange: () => setError(null) })}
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
        aria-label="Cell editor"
        aria-invalid={error !== null}
      />
      {error !== null ? <EditorError message={error} /> : null}
    </form>
  );
}
