import { useMemo, useRef, useState } from "react";
import { Icon } from "../columns/icons.js";
import { Item } from "../columns/menuParts.js";
import type { GridColumnMeta } from "../components/types.js";
import { isImeKey } from "../editing/ime.js";
import { useLabels } from "../labels.js";
import { anyOf } from "./condition.js";
import { checkedChoices, type FilterChoice } from "./choices.js";
import { draftOf, FILTER_OPERATORS, readBound, valueOf, type FilterDraft } from "./draft.js";
import type { GridFilterKind, GridFilterOperator } from "./types.js";

/** Choices from which the checklist gets a search field. */
const SEARCH_THRESHOLD = 8;

/** Most choices drawn at once; the search reaches the others. */
const MAX_CHOICES = 200;

export interface ColumnFilter {
  kind: GridFilterKind;
  /** Its format and language say how a number is typed. */
  column: GridColumnMeta;
  /** The column's value in the filter state; undefined without a filter. */
  value: unknown;
  /** `undefined` takes the filter off. */
  onChange: (value: unknown) => void;
  /** Lists the values for the checklist. A new function means a new list. */
  getChoices: () => FilterChoice[];
}

/** The filter of one column: a condition, and the value, the two ends or the checklist for it. */
export function FilterFields({
  name,
  filter: { kind, column, value, onChange, getChoices },
  onEnter,
}: {
  name: string;
  filter: ColumnFilter;
  onEnter: () => void;
}) {
  const { filter: labels, filterConditions } = useLabels();
  const conditionRef = useRef<HTMLSelectElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<FilterDraft>(() => draftOf(kind, value, column));
  // What was typed counts only while the state agrees: its owner can refuse or change it.
  const draft =
    JSON.stringify(valueOf(kind, typed, column)) === JSON.stringify(value)
      ? typed
      : draftOf(kind, value, column);
  const change = (next: FilterDraft) => {
    setTyped(next);
    const nextValue = valueOf(kind, next, column);
    if (JSON.stringify(nextValue) !== JSON.stringify(value)) onChange(nextValue);
  };

  const offered = FILTER_OPERATORS[kind];
  const operators = offered.includes(draft.operator) ? offered : [draft.operator, ...offered];
  const dates = kind === "date";
  const operatorName = (operator: GridFilterOperator) =>
    dates && operator === "equals" ? filterConditions.equalsDate : filterConditions[operator];
  const needsValue = !["anyOf", "empty", "notEmpty"].includes(draft.operator);
  const between = draft.operator === "between";

  const field = (part: "first" | "second") => {
    const text = draft[part];
    const label = !between
      ? labels.value(name)
      : part === "first"
        ? labels.from(name)
        : labels.to(name);
    const comparesText = draft.operator === "contains" || kind === "text" || kind === "choice";
    return (
      <div className="gridly-column-menu-field">
        <input
          ref={part === "first" ? inputRef : undefined}
          className="gridly-filter-input"
          type={dates && !comparesText ? "date" : "text"}
          inputMode={kind === "number" && !comparesText ? "decimal" : undefined}
          placeholder={
            !between ? labels.placeholder : part === "first" ? labels.fromShort : labels.toShort
          }
          aria-label={label}
          aria-invalid={
            !comparesText && text.trim() !== "" && readBound(kind, text, column) === undefined
              ? true
              : undefined
          }
          value={text}
          onChange={(event) => change({ ...draft, [part]: event.target.value })}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || isImeKey(event.nativeEvent)) return;
            // Closing moves the focus to the menu button, which this Enter would then press.
            event.preventDefault();
            onEnter();
          }}
        />
      </div>
    );
  };

  return (
    <div className="gridly-column-filter">
      <div className="gridly-column-filter-condition">
        <Icon name="filter" />
        <select
          ref={conditionRef}
          aria-label={labels.condition(name)}
          value={draft.operator}
          onChange={(event) =>
            change({ ...draft, operator: event.target.value as GridFilterOperator })
          }
        >
          {operators.map((operator) => (
            <option key={operator} value={operator}>
              {operatorName(operator)}
            </option>
          ))}
        </select>
        {value !== undefined || draft.first !== "" || draft.second !== "" ? (
          <Item
            label={labels.clear}
            title={labels.clear}
            onClick={() => {
              // The button goes away, and its focus would go with it.
              (inputRef.current ?? conditionRef.current)?.focus();
              const operator = needsValue ? draft.operator : draftOf(kind, undefined).operator;
              change({ operator, first: "", second: "" });
            }}
          >
            <Icon name="clear" />
          </Item>
        ) : null}
      </div>
      {needsValue ? (
        <div className="gridly-column-filter-values">
          {field("first")}
          {between ? field("second") : null}
        </div>
      ) : null}
      {draft.operator === "anyOf" ? (
        <Checklist name={name} value={value} onChange={onChange} getChoices={getChoices} />
      ) : null}
    </div>
  );
}

function Checklist({
  name,
  value,
  onChange,
  getChoices,
}: Pick<ColumnFilter, "value" | "onChange" | "getChoices"> & { name: string }) {
  const labels = useLabels().filter;
  const [query, setQuery] = useState("");
  const choices = useMemo(getChoices, [getChoices]);
  const checked = checkedChoices(value, choices);
  const wanted = query.trim().toLowerCase();
  const found = choices.filter((choice) => choice.label.toLowerCase().includes(wanted));
  const shown = found.slice(0, MAX_CHOICES);
  return (
    <>
      {choices.length > SEARCH_THRESHOLD ? (
        <div className="gridly-column-menu-field">
          <Icon name="search" />
          <input
            type="search"
            className="gridly-filter-input"
            placeholder={labels.findValue}
            aria-label={labels.findValue}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      ) : null}
      <div role="group" aria-label={labels.value(name)} className="gridly-column-filter-choices">
        {shown.map((choice) => {
          const isChecked = checked.includes(choice.value);
          return (
            <label
              key={`${typeof choice.value}:${String(choice.value)}`}
              className="gridly-column-menu-check"
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() =>
                  onChange(
                    anyOf(
                      isChecked
                        ? checked.filter((entry) => entry !== choice.value)
                        : [...checked, choice.value],
                    ),
                  )
                }
              />
              <Icon name={isChecked ? "checkboxOn" : "checkboxOff"} />
              <span>{choice.label}</span>
            </label>
          );
        })}
      </div>
      <div role="status" className="gridly-column-menu-title">
        {found.length === 0
          ? labels.noValue
          : found.length > shown.length
            ? labels.moreValues(found.length - shown.length)
            : ""}
      </div>
    </>
  );
}
