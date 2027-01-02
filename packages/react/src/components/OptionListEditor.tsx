"use client";

import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { PreparedValue } from "../editing/cellValue.js";
import { isImeKey } from "../editing/ime.js";
import { optionLabel, sameChoices, type NormalizedOption } from "../editing/options.js";
import { FLOATING_STYLE, useFloatingPanel } from "../editing/useFloatingPanel.js";
import { useLabels } from "../labels.js";
import { choiceLabel } from "../cellTypes/tags.js";
import { EDITOR_STYLE } from "./EditorError.js";

/** Options seen at once; a longer list scrolls. */
const VISIBLE_OPTIONS = 8;

/** Options mounted above and below the ones in view. */
const OVERSCAN = 4;

/** Height of an option in pixels. It is fixed, so a long list mounts only what is in view. */
const OPTION_HEIGHT = { fine: 32, coarse: 44 };

/** Text for searching: without case and accents, so "da nang" finds "Đà Nẵng". */
function searchable(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
}

export interface OptionListEditorProps {
  options: readonly NormalizedOption[];
  initial: unknown;
  /** Several options can be chosen; the value is an array. */
  multiple?: boolean;
  /** Text that is no option can be chosen as a value of its own. */
  allowNew?: boolean;
  prepare: (value: unknown) => PreparedValue;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  commitOnBlur: boolean;
}

/**
 * Editor of a searchable `select` and of a `multiselect`: a search field in the
 * cell (an ARIA combobox) with its list of options floating next to it.
 *
 * Typing searches and the arrow keys move through the list. For one choice, Enter
 * or a click saves it. For several, Space or a click checks an option, Enter checks
 * the option found by a search and otherwise saves. Escape cancels. Leaving the
 * editor saves the checked options, or with Tab the one option moved to.
 */
export function OptionListEditor({
  options,
  initial,
  multiple = false,
  allowNew = false,
  prepare,
  onCommit,
  onCancel,
  commitOnBlur,
}: OptionListEditorProps): ReactNode {
  const labels = useLabels();
  const id = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  /** One choice only: the option Tab takes along. */
  const tabbed = useRef<NormalizedOption | null>(null);

  const [entries, setEntries] = useState<readonly NormalizedOption[]>(() => {
    if (multiple) {
      // Values no option has, such as pasted ones, are listed so they can be taken out.
      const strays = Array.isArray(initial)
        ? initial.filter((value) => !options.some((option) => option.value === value))
        : [];
      return [...strays.map((value) => ({ value, label: String(value) })), ...options];
    }
    // Asked once, when the editor opens: a column that rejects "" cannot be cleared.
    const clearable = !options.some((option) => option.value === "") && prepare("").ok;
    return clearable ? [{ value: "", label: labels.editor.noSelection }, ...options] : options;
  });
  const texts = useMemo(
    () =>
      entries.map((entry) =>
        [entry.label, String(entry.value), entry.keywords ?? ""].map(searchable).join("\n"),
      ),
    [entries],
  );
  const [rowHeight] = useState(() =>
    typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches
      ? OPTION_HEIGHT.coarse
      : OPTION_HEIGHT.fine,
  );

  const [chosen, setChosen] = useState<unknown[]>(() =>
    multiple ? (Array.isArray(initial) ? initial : []) : [initial ?? ""],
  );
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const wanted = searchable(query);
  const matching = useMemo(
    () => (wanted === "" ? entries : entries.filter((_, index) => texts[index]?.includes(wanted))),
    [entries, texts, wanted],
  );
  /** What was typed, offered as a new value while no option is called that. */
  const added =
    allowNew && wanted !== "" && !texts.some((text) => text.split("\n").includes(wanted))
      ? query.trim()
      : undefined;
  const found =
    added === undefined
      ? matching
      : [...matching, { value: added, label: labels.cells.addOption(added) }];
  const inChosen = useMemo(() => new Set(chosen), [chosen]);

  const startAt = () => entries.findIndex((entry) => inChosen.has(entry.value));
  const [active, setActive] = useState(startAt);
  const heightOf = (count: number) => Math.min(count, VISIBLE_OPTIONS) * rowHeight;
  const [scrollTop, setScrollTop] = useState(() =>
    Math.max(0, Math.min(active - 2, entries.length - VISIBLE_OPTIONS) * rowHeight),
  );
  useLayoutEffect(() => {
    const list = listRef.current;
    if (list !== null && list.scrollTop !== scrollTop) list.scrollTop = scrollTop;
  }, [scrollTop]);

  useFloatingPanel(anchorRef, panelRef, "beside");

  /** Highlights an option and scrolls the list just enough to show it. */
  const highlight = (index: number, count = found.length) => {
    setActive(index);
    const listHeight = heightOf(count);
    const top = index * rowHeight;
    setScrollTop(Math.max(0, Math.min(top, Math.max(scrollTop, top + rowHeight - listHeight))));
  };

  const search = (text: string) => {
    // Leading blanks say nothing, and Space on a cell opens this editor.
    const next = text.trimStart();
    setQuery(next);
    setError(null);
    setScrollTop(0);
    setActive(searchable(next) === "" ? startAt() : 0);
  };

  const finish = (end: () => void) => {
    if (done.current) return;
    done.current = true;
    end();
  };

  const isUnchanged = (value: unknown) =>
    multiple
      ? sameChoices(value, initial) || (initial == null && sameChoices(value, []))
      : Object.is(value, initial ?? "");

  /** Saves a valid value; an invalid one keeps the editor open with its message. */
  const save = (value: unknown) => {
    if (isUnchanged(value)) {
      finish(onCancel);
      return;
    }
    const prepared = prepare(value);
    if (prepared.ok) finish(() => onCommit(prepared.value));
    else setError(prepared.message);
  };

  const toggle = (option: NormalizedOption) => {
    setError(null);
    setChosen(
      inChosen.has(option.value)
        ? chosen.filter((value) => value !== option.value)
        : [...chosen, option.value],
    );
  };

  const pick = (option: NormalizedOption) => {
    if (multiple) {
      toggle(option);
      if (option.value === added) setEntries([...entries, { value: added, label: added }]);
      if (allowNew) setQuery("");
    } else save(option.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // These keys belong to the IME composition, not to the list.
    if (isImeKey(event.nativeEvent)) return;
    const current = found[active];
    const last = found.length - 1;
    const steps: Partial<Record<string, number>> = {
      ArrowDown: 1,
      ArrowUp: -1,
      PageDown: VISIBLE_OPTIONS,
      PageUp: -VISIBLE_OPTIONS,
    };
    const step = steps[event.key];
    if (step !== undefined) {
      event.preventDefault();
      if (last < 0) return;
      const from = active === -1 && step < 0 ? last + 1 : active;
      const next = Math.max(0, Math.min(last, from + step));
      highlight(next);
      tabbed.current = found[next] ?? null;
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      finish(onCancel);
      return;
    }
    if (event.key === " " && multiple && query === "") {
      event.preventDefault();
      if (current !== undefined) toggle(current);
      return;
    }
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (!multiple) {
      if (current !== undefined) save(current.value);
      // Nothing matches the search: the list says so. Without a search nothing was chosen.
      else if (wanted === "") finish(onCancel);
      return;
    }
    if (wanted === "") {
      save(chosen);
      return;
    }
    if (current === undefined) return;
    toggle(current);
    setQuery("");
    const at = entries.indexOf(current);
    if (at === -1) {
      setEntries([...entries, { value: current.value, label: String(current.value) }]);
    }
    highlight(at === -1 ? entries.length : at, entries.length + (at === -1 ? 1 : 0));
  };

  const handleBlur = () => {
    // Focus only leaves the field when it leaves the editor.
    // With `allowNew`, what is in the search field counts: one choice goes as Enter would
    // take it; several take a new value only when no option could have been meant.
    const value = multiple
      ? added !== undefined && matching.length === 0
        ? [...chosen, added]
        : chosen
      : (tabbed.current?.value ?? (allowNew && wanted !== "" ? found[active]?.value : undefined));
    if (!commitOnBlur || value === undefined || isUnchanged(value)) finish(onCancel);
    else finish(() => onCommit(prepare(value).value));
  };

  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
  const mounted = found.slice(first, first + VISIBLE_OPTIONS + 2 * OVERSCAN + 1);
  const optionId = (index: number) => `${id}-option-${index}`;
  const current = multiple
    ? chosen.map((value) => optionLabel(entries, value)).join(", ")
    : initial == null || initial === ""
      ? ""
      : optionLabel(options, initial);

  return (
    <div
      ref={anchorRef}
      className="gridly-editor-form"
      data-gridly-editor=""
      style={EDITOR_STYLE}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <input
        type="text"
        role="combobox"
        className="gridly-editor-input"
        autoFocus
        autoComplete="off"
        value={query}
        placeholder={current === "" ? labels.cells.search : current}
        aria-label={labels.editor.cellEditor}
        aria-expanded="true"
        aria-autocomplete="list"
        aria-controls={`${id}-list`}
        aria-activedescendant={found[active] === undefined ? undefined : optionId(active)}
        aria-invalid={error !== null}
        // What is chosen is only a placeholder, which not every screen reader reads.
        aria-describedby={current === "" ? undefined : `${id}-current`}
        onChange={(event) => {
          search(event.target.value);
          tabbed.current = null;
        }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
      />
      <span id={`${id}-current`} hidden>
        {current}
      </span>
      <div
        ref={panelRef}
        className="gridly-editor-panel"
        style={FLOATING_STYLE}
        // The field keeps the focus while the list is clicked or scrolled.
        onMouseDown={(event) => event.preventDefault()}
      >
        {error !== null ? (
          <span role="alert" aria-live="polite" className="gridly-editor-error">
            {error}
          </span>
        ) : null}
        <div
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={labels.cells.options}
          aria-multiselectable={multiple || undefined}
          className="gridly-option-list"
          style={{ height: heightOf(found.length), overflowY: "auto", position: "relative" }}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        >
          <div role="presentation" style={{ height: found.length * rowHeight }}>
            {mounted.map((option, offset) => {
              const index = first + offset;
              const selected = inChosen.has(option.value);
              return (
                <div
                  key={`${typeof option.value}:${option.value}`}
                  id={optionId(index)}
                  role="option"
                  aria-selected={selected}
                  aria-setsize={found.length}
                  aria-posinset={index + 1}
                  data-active={index === active ? "" : undefined}
                  className="gridly-option"
                  style={{
                    position: "absolute",
                    top: index * rowHeight,
                    left: 0,
                    right: 0,
                    height: rowHeight,
                  }}
                  onClick={() => {
                    setActive(index);
                    pick(option);
                  }}
                >
                  {multiple ? (
                    <span className="gridly-checkbox" aria-hidden="true" data-checked={selected} />
                  ) : null}
                  <span className="gridly-option-label">
                    {/* A person is picked by name, also in a column that shows only the picture. */}
                    {choiceLabel(
                      option.face ? { ...option, face: { ...option.face, only: false } } : option,
                      option.value,
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div role="status" className="gridly-option-empty">
          {found.length === 0 ? labels.cells.noOptions : null}
        </div>
      </div>
    </div>
  );
}
