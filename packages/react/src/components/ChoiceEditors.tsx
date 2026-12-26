"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useLabels } from "../labels.js";
import { EDITOR_STYLE, EditorError } from "./EditorError.js";
import type { PreparedValue } from "../editing/cellValue.js";
import type { NormalizedOption } from "../editing/options.js";

interface ChoiceEditorProps {
  initial: unknown;
  /** Validates the chosen value, which already has its final type. */
  prepare: (value: unknown) => PreparedValue;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  /** Leaving the editor saves a changed value, valid or not, instead of cancelling. */
  commitOnBlur?: boolean;
}

/**
 * Shared lifecycle of the select and checkbox editors: Enter commits the chosen
 * value (an invalid one keeps the editor open with its message), Escape cancels,
 * and leaving the editor cancels, or with `commitOnBlur` saves a changed value as
 * it is. Neither uses a React Hook Form session, since there is no text to track.
 */
function useChoiceEditor<T>({
  initial,
  current,
  prepare,
  onCommit,
  onCancel,
  commitOnBlur = false,
}: ChoiceEditorProps & { current: T }) {
  const done = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const commit = (value: unknown) => {
    if (done.current) return;
    const prepared = prepare(value);
    if (!prepared.ok) {
      setError(prepared.message);
      return;
    }
    done.current = true;
    onCommit(prepared.value);
  };

  const cancel = () => {
    if (done.current) return;
    done.current = true;
    onCancel();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>, value: unknown) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit(value);
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
  };

  const handleBlur = (value: unknown) => {
    if (done.current) return;
    if (!commitOnBlur || Object.is(value, initial ?? "") || Object.is(value, initial)) {
      cancel();
      return;
    }
    done.current = true;
    onCommit(prepare(value).value);
  };

  return { error, setError, commit, handleKeyDown, handleBlur, current };
}

export interface SelectEditorProps extends ChoiceEditorProps {
  options: readonly NormalizedOption[];
}

/**
 * Active-cell editor of a `select` column: a native drop-down, so it needs no
 * popup of its own and works with every assistive technology. Picking an option
 * with the pointer saves it; with the keyboard, arrows move through the options
 * and Enter saves.
 *
 * The empty choice is listed only where the column accepts it, and never as a
 * blank line. An option of the column with the value `""` takes its place.
 */
export function SelectEditor(props: SelectEditorProps) {
  const { options, initial, prepare } = props;
  const labels = useLabels().editor;
  const ownEmpty = options.some((option) => option.value === "");
  // Asked once, when the editor opens: a column that rejects "" cannot be cleared.
  const [clearable] = useState(() => !ownEmpty && prepare("").ok);
  const [value, setValue] = useState<unknown>(initial ?? "");
  const pointer = useRef(false);
  const { error, setError, commit, handleKeyDown, handleBlur } = useChoiceEditor({
    ...props,
    current: value,
  });

  // A value that is not an option, such as one pasted earlier, stays visible.
  const known = value === "" || options.some((option) => option.value === value);
  const toValue = (text: string): unknown =>
    options.find((option) => String(option.value) === text)?.value ?? text;

  return (
    <form
      className="gridly-editor-form"
      data-gridly-editor=""
      style={EDITOR_STYLE}
      onKeyDown={(event) => event.stopPropagation()}
      onSubmit={(event) => event.preventDefault()}
    >
      <select
        className="gridly-editor-input gridly-editor-select"
        value={String(value)}
        autoFocus
        aria-label={labels.cellEditor}
        aria-invalid={error !== null}
        onPointerDown={() => {
          pointer.current = true;
        }}
        onKeyDown={(event) => {
          pointer.current = false;
          handleKeyDown(event, value);
        }}
        onChange={(event) => {
          const next = toValue(event.target.value);
          setValue(next);
          setError(null);
          if (pointer.current) commit(next);
        }}
        onBlur={() => handleBlur(value)}
      >
        {clearable ? <option value="">{labels.noSelection}</option> : null}
        {/* Without it the browser would show the first option as if it were chosen. */}
        {!clearable && !ownEmpty && value === "" ? (
          <option value="" disabled hidden>
            {labels.select}
          </option>
        ) : null}
        {known ? null : <option value={String(value)}>{String(value)}</option>}
        {options.map((option) => (
          <option key={String(option.value)} value={String(option.value)}>
            {option.label}
          </option>
        ))}
      </select>
      {error !== null ? <EditorError message={error} /> : null}
    </form>
  );
}

/**
 * Active-cell editor of a `checkbox` column. Space toggles the box, Enter saves
 * it, Escape cancels, and leaving the editor with Tab saves a changed box.
 */
export function CheckboxEditor(props: ChoiceEditorProps) {
  const { initial } = props;
  const labels = useLabels().editor;
  const [checked, setChecked] = useState(initial === true);
  const { error, setError, handleKeyDown, handleBlur } = useChoiceEditor({
    ...props,
    initial: initial === true,
    current: checked,
  });

  return (
    <form
      className="gridly-editor-form"
      data-gridly-editor=""
      style={EDITOR_STYLE}
      onKeyDown={(event) => event.stopPropagation()}
      onSubmit={(event) => event.preventDefault()}
    >
      <input
        type="checkbox"
        className="gridly-editor-input gridly-editor-checkbox"
        checked={checked}
        autoFocus
        aria-label={labels.cellEditor}
        aria-invalid={error !== null}
        onChange={(event) => {
          setChecked(event.target.checked);
          setError(null);
        }}
        onKeyDown={(event) => handleKeyDown(event, checked)}
        onBlur={() => handleBlur(checked)}
      />
      {error !== null ? <EditorError message={error} /> : null}
    </form>
  );
}
