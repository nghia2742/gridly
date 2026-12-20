"use client";

import { useForm } from "react-hook-form";
import { useState, useRef, type KeyboardEvent } from "react";

export type EditorKind = "text" | "number";

export interface EditorCellProps {
  initial: unknown;
  kind: EditorKind;
  validate: (value: unknown) => string | null;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
}

/**
 * Active-cell editor mounted only for the editing cell (GRID-015).
 *
 * One React Hook Form instance per active editor session; no form instance is
 * created for any other cell. Enter commits, Escape cancels, Tab commits and
 * closes, blur cancels (restores the original value).
 */
export function EditorCell({ initial, kind, validate, onCommit, onCancel }: EditorCellProps) {
  const { register, handleSubmit } = useForm<{ value: string }>({
    defaultValues: { value: initial == null ? "" : String(initial) },
  });

  const committed = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const commit = handleSubmit((data) => {
    if (committed.current) return;
    const raw = data.value;
    let parsed: unknown = raw;
    if (kind === "number") {
      if (raw === "") {
        parsed = undefined;
      } else {
        const numeric = Number(raw);
        if (Number.isNaN(numeric)) {
          setError("Invalid number");
          return;
        }
        parsed = numeric;
      }
    }
    const message = validate(parsed);
    if (message !== null) {
      setError(message);
      return;
    }
    committed.current = true;
    onCommit(parsed);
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
    onCancel();
  };

  return (
    <form
      className="gridly-editor-form"
      data-gridly-editor=""
      onKeyDown={(event) => event.stopPropagation()}
      onSubmit={(event) => event.preventDefault()}
    >
      <input
        {...register("value", { onChange: () => setError(null) })}
        className="gridly-editor-input"
        type={kind === "number" ? "number" : "text"}
        autoFocus
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        aria-label="Cell editor"
        aria-invalid={error !== null}
      />
      {error !== null ? (
        <span role="alert" aria-live="polite" className="gridly-editor-error">
          {error}
        </span>
      ) : null}
    </form>
  );
}
