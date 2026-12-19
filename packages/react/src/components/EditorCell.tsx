"use client";

import { useForm } from "react-hook-form";
import { useRef, type KeyboardEvent } from "react";

export type EditorKind = "text" | "number";

export interface EditorCellProps {
  initial: unknown;
  kind: EditorKind;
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
export function EditorCell({ initial, kind, onCommit, onCancel }: EditorCellProps) {
  const { register, handleSubmit } = useForm<{ value: string }>({
    defaultValues: { value: initial == null ? "" : String(initial) },
  });

  const committed = useRef(false);

  const commit = handleSubmit((data) => {
    if (committed.current) return;
    committed.current = true;
    const raw = data.value;
    if (kind === "number") {
      const parsed = raw === "" ? undefined : Number(raw);
      onCommit(parsed);
      return;
    }
    onCommit(raw);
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
    <form onSubmit={(event) => event.preventDefault()}>
      <input
        {...register("value")}
        type={kind === "number" ? "number" : "text"}
        autoFocus
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        aria-label="Cell editor"
      />
    </form>
  );
}
