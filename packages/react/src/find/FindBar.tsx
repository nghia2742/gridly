import { useLayoutEffect, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import type { HistoryDirection } from "@niano/gridly-core";
import { Icon, type IconName } from "../columns/icons.js";
import { isImeKey } from "../editing/ime.js";
import { useLabels } from "../labels.js";
import { historyShortcut } from "../state/historyShortcut.js";
import type { FindOptions } from "./matches.js";

export interface FindBarProps {
  // `Ref` and not `RefObject`: the types of React 18 and 19 disagree on the latter.
  barRef: Ref<HTMLDivElement>;
  inputRef: { readonly current: HTMLInputElement | null };
  query: string;
  options: FindOptions;
  status: string;
  hasMatches: boolean;
  onChange: (query: string, options: FindOptions) => void;
  onStep: (move: "next" | "previous") => void;
  onClose: () => void;
  /** Undo or redo pressed on a button of the bar. Its text fields keep the browser's own undo. */
  onHistory?: ((direction: HistoryDirection) => void) | undefined;
  /** Absent in a read-only grid. */
  replace?: {
    onReplace: (replacement: string) => void;
    onReplaceAll: (replacement: string) => void;
  };
}

function Tool({
  label,
  icon,
  pressed,
  disabled = false,
  onClick,
}: {
  label: string;
  icon: IconName;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="gridly-find-button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      // Not `disabled`: that would drop the focus with the last match.
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
    >
      <Icon name={icon} />
    </button>
  );
}

/**
 * The find bar. It takes its own row at the top of the scroll container and stays there, so it
 * covers no cell and the grid keeps its outer size.
 */
export function FindBar({
  barRef,
  inputRef,
  query,
  options,
  status,
  hasMatches,
  onChange,
  onStep,
  onClose,
  onHistory,
  replace,
}: FindBarProps): ReactNode {
  const labels = useLabels().find;
  const [replacement, setReplacement] = useState("");
  useLayoutEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    // The text of the last search, ready to be typed over.
    inputRef.current?.select();
  }, [inputRef]);

  const onEnter = (event: KeyboardEvent, act: () => void) => {
    if (event.key !== "Enter" || isImeKey(event.nativeEvent)) return;
    event.preventDefault();
    act();
  };
  const toggle = (name: keyof FindOptions) =>
    onChange(query, { ...options, [name]: !options[name] });

  return (
    <div
      ref={barRef}
      role="search"
      aria-label={labels.title}
      className="gridly-find-bar"
      // Inline so the bar stays in view without the stylesheet. Above the header (4).
      style={{ position: "sticky", top: 0, left: 0, zIndex: 5 }}
      // Grid shortcuts and paste must not act on what is done in the bar.
      onPaste={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (isImeKey(event.nativeEvent)) return;
        const direction = historyShortcut(event);
        if (direction !== undefined) {
          if (onHistory === undefined || event.target instanceof HTMLInputElement) return;
          event.preventDefault();
          onHistory(direction);
        } else if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        } else if (isFindShortcut(event)) {
          event.preventDefault();
          inputRef.current?.focus();
          inputRef.current?.select();
        }
      }}
    >
      <div className="gridly-find-row">
        <div className="gridly-column-menu-field gridly-find-field">
          <Icon name="search" />
          <input
            ref={inputRef as Ref<HTMLInputElement>}
            className="gridly-filter-input"
            placeholder={labels.find}
            aria-label={labels.find}
            value={query}
            onChange={(event) => onChange(event.target.value, options)}
            onKeyDown={(event) =>
              onEnter(event, () => onStep(event.shiftKey ? "previous" : "next"))
            }
          />
          <span role="status" className="gridly-find-status">
            {status}
          </span>
        </div>
        <div className="gridly-find-tools">
          <Tool
            label={labels.previous}
            icon="chevronUp"
            disabled={!hasMatches}
            onClick={() => onStep("previous")}
          />
          <Tool
            label={labels.next}
            icon="chevronDown"
            disabled={!hasMatches}
            onClick={() => onStep("next")}
          />
          <Tool
            label={labels.matchCase}
            icon="matchCase"
            pressed={options.matchCase}
            onClick={() => toggle("matchCase")}
          />
          <Tool
            label={labels.wholeCell}
            icon="wholeCell"
            pressed={options.wholeCell}
            onClick={() => toggle("wholeCell")}
          />
          <Tool label={labels.close} icon="clear" onClick={onClose} />
        </div>
      </div>
      {replace ? (
        <div className="gridly-find-row">
          <div className="gridly-column-menu-field gridly-find-field">
            <input
              className="gridly-filter-input"
              placeholder={labels.replaceWith}
              aria-label={labels.replaceWith}
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
              onKeyDown={(event) => onEnter(event, () => replace.onReplace(replacement))}
            />
          </div>
          <div className="gridly-find-tools">
            <button
              type="button"
              className="gridly-find-button"
              aria-disabled={!hasMatches || undefined}
              onClick={hasMatches ? () => replace.onReplace(replacement) : undefined}
            >
              {labels.replace}
            </button>
            <button
              type="button"
              className="gridly-find-button"
              aria-disabled={!hasMatches || undefined}
              onClick={hasMatches ? () => replace.onReplaceAll(replacement) : undefined}
            >
              {labels.replaceAll}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Ctrl/Cmd+F. AltGr reports Ctrl+Alt on some keyboard layouts. */
export function isFindShortcut(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === "f"
  );
}
