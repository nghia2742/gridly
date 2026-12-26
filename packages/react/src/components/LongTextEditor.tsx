"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { PreparedValue } from "../editing/cellValue.js";
import { isImeKey } from "../editing/ime.js";
import { FLOATING_STYLE, useFloatingPanel } from "../editing/useFloatingPanel.js";
import { useLabels } from "../labels.js";
import { EDITOR_STYLE } from "./EditorError.js";

export interface LongTextEditorProps {
  initial: unknown;
  prepare: (text: string) => PreparedValue;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  commitOnBlur: boolean;
  replace: boolean;
}

/** Puts a line break where the caret is; the browser can undo it where it still offers that. */
function insertLineBreak(field: HTMLTextAreaElement): void {
  const { ownerDocument, selectionStart, selectionEnd } = field;
  if (ownerDocument.execCommand?.("insertText", false, "\n")) return;
  field.setRangeText("\n", selectionStart, selectionEnd, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Active-cell editor of a `longtext` column: a field of several lines that floats
 * over the grid. Enter saves, Alt+Enter (or Shift+Enter) starts a new line, Escape
 * cancels, and leaving the editor saves a changed text, valid or not, in a form.
 */
export function LongTextEditor({
  initial,
  prepare,
  onCommit,
  onCancel,
  commitOnBlur,
  replace,
}: LongTextEditorProps): ReactNode {
  const labels = useLabels().editor;
  // A field holds "\n" only, so other line breaks must not look like a change.
  const [initialText] = useState(() =>
    initial == null ? "" : String(initial).replace(/\r\n?/g, "\n"),
  );
  const [text, setText] = useState(replace ? "" : initialText);
  const [error, setError] = useState<string | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const touched = useRef(false);
  const done = useRef(false);
  useFloatingPanel(anchorRef, panelRef, "over");

  // After the panel is shown: a hidden field cannot take the focus.
  useLayoutEffect(() => {
    const field = fieldRef.current;
    field?.focus({ preventScroll: true });
    field?.setSelectionRange(field.value.length, field.value.length);
  }, []);

  const finish = (end: () => void) => {
    if (done.current) return;
    done.current = true;
    end();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter confirms and Escape cancels the IME composition, not the cell.
    if (isImeKey(event.nativeEvent)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      finish(onCancel);
      return;
    }
    // Shift+Enter is a new line in every text field.
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    if (event.altKey) {
      insertLineBreak(event.currentTarget);
      return;
    }
    if (text === initialText && !replace) {
      finish(onCancel);
      return;
    }
    const prepared = prepare(text);
    if (prepared.ok) finish(() => onCommit(prepared.value));
    else setError(prepared.message);
  };

  const handleBlur = () => {
    if (!commitOnBlur || text === initialText || (replace && !touched.current)) finish(onCancel);
    else finish(() => onCommit(prepare(text).value));
  };

  return (
    <div
      ref={anchorRef}
      className="gridly-editor-form"
      data-gridly-editor=""
      style={EDITOR_STYLE}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div ref={panelRef} className="gridly-editor-panel" style={FLOATING_STYLE}>
        <textarea
          ref={fieldRef}
          className="gridly-editor-input gridly-editor-textarea"
          rows={Math.min(12, Math.max(4, text.split("\n").length + 1))}
          value={text}
          aria-label={labels.cellEditor}
          aria-invalid={error !== null}
          onChange={(event) => {
            touched.current = true;
            setText(event.target.value);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
        {error !== null ? (
          <span role="alert" aria-live="polite" className="gridly-editor-error">
            {error}
          </span>
        ) : null}
      </div>
    </div>
  );
}
