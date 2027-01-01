"use client";

import Link from "next/link";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { LineIcon, type LineIconName } from "@/components/line-icon";
import { cn } from "@/lib/utils";
import {
  columnCounts,
  columnFeatures,
  columnOverscans,
  columnsAreVirtual,
  columnVirtualizations,
  failRates,
  gridFeatures,
  heights,
  latencies,
  overscans,
  rowCounts,
  rowHeights,
  type BooleanSetting,
  type PlaygroundSettings,
} from "./settings";

type Change = (next: Partial<PlaygroundSettings>) => void;

/** Settings that belong together, under a short name. */
function Group({ title, children }: { title?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={title ? id : undefined} className="min-w-0">
      {title ? (
        <p id={id} className="pb-1 text-[0.8125rem] font-semibold">
          {title}
        </p>
      ) : null}
      {children}
    </div>
  );
}

function Toggle({
  label,
  hint,
  below = false,
  name,
  settings,
  onChange,
  disabled = false,
}: {
  label: string;
  hint?: string;
  /** Puts a longer hint on its own line. */
  below?: boolean;
  name: BooleanSetting;
  settings: PlaygroundSettings;
  onChange: Change;
  disabled?: boolean;
}) {
  const hintId = useId();
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-0.5 text-sm has-disabled:cursor-default has-disabled:opacity-50 pointer-fine:min-h-8.5">
      <span className="min-w-0">
        {label}
        {hint ? (
          <span
            id={hintId}
            aria-hidden="true"
            className={cn("text-[0.8125rem] text-muted-foreground", below ? "block" : "ml-2")}
          >
            {hint}
          </span>
        ) : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="settings-switch"
        aria-describedby={hint ? hintId : undefined}
        checked={settings[name]}
        disabled={disabled}
        onChange={(event) => onChange({ [name]: event.target.checked })}
      />
    </label>
  );
}

/** One of a few values, all in view. The controls of a group line up on both sides. */
function Choice<Value extends number | string>({
  label,
  groupLabel = label,
  value,
  options,
  format = String,
  describe,
  draw,
  onChange,
  disabled = false,
}: {
  label: string;
  /** The name of the group, where the label alone is not enough. It contains the label. */
  groupLabel?: string;
  value: Value;
  options: readonly Value[];
  format?: (value: Value) => string;
  /** The value in full, where the short text needs its unit. */
  describe?: (value: Value) => string;
  /** A small picture of what the value looks like. */
  draw?: (value: Value) => ReactNode;
  onChange: (value: Value) => void;
  disabled?: boolean;
}) {
  const name = useId();
  return (
    <div
      className={cn(
        "grid min-h-12 grid-cols-[6.5rem_minmax(0,1fr)] items-center text-sm pointer-fine:min-h-10",
        disabled && "opacity-50",
      )}
    >
      <span>{label}</span>
      <div
        role="radiogroup"
        aria-label={groupLabel}
        className="flex flex-wrap rounded-lg bg-secondary p-[3px] tabular-nums"
      >
        {options.map((option) => (
          <label
            key={String(option)}
            title={describe?.(option)}
            className={cn(
              "relative flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[5px] px-0.5 whitespace-nowrap text-muted-foreground has-checked:bg-card has-checked:font-semibold has-checked:text-link has-checked:shadow-[inset_0_0_0_1.5px_var(--primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring pointer-fine:h-7",
              !disabled && "cursor-pointer hover:not-has-checked:text-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              className="absolute inset-0 cursor-[inherit] opacity-0"
              value={String(option)}
              aria-label={describe?.(option)}
              checked={option === value}
              disabled={disabled}
              onChange={() => onChange(option)}
            />
            {draw?.(option)}
            {format(option)}
          </label>
        ))}
      </div>
    </div>
  );
}

const count = (value: number) => value.toLocaleString("en-US");
/** Fits five choices side by side. */
const shortCount = (value: number) =>
  value >= 1_000_000 ? `${value / 1_000_000}M` : value >= 1000 ? `${value / 1000}k` : count(value);

/** Lines as close together as the rows will be. */
function RowLines({ gap }: { gap: number }) {
  const lines = { 28: [2, 5, 8, 11, 14], 35: [2, 6, 10, 14], 44: [2, 8, 14] }[gap] ?? [];
  return (
    <svg viewBox="0 0 12 16" aria-hidden="true" className="h-3.5 w-2.5" stroke="currentColor">
      <path strokeWidth="1.5" d={lines.map((y) => `M0 ${y}h12`).join("")} />
    </svg>
  );
}

function Swatch({ theme }: { theme: "default" | "custom" }) {
  return (
    <span
      aria-hidden="true"
      className="size-3 rounded-[3px] ring-1 ring-white/70"
      style={{ background: theme === "default" ? "#1c4d8d" : "#006d69" }}
    />
  );
}

const tabs: Array<{ id: string; label: string; icon: LineIconName }> = [
  { id: "table", label: "Table", icon: "rows" },
  { id: "features", label: "Features", icon: "checkbox" },
  { id: "server", label: "Server", icon: "send" },
];

/** Every switch of the playground, one group at a time. */
export function SettingsPanel({
  settings,
  onChange,
  action,
}: {
  settings: PlaygroundSettings;
  onChange: Change;
  /** Sits beside the tabs. */
  action?: ReactNode;
}) {
  const [current, setCurrent] = useState(0);
  const offForm = !settings.editable;
  const shared = { settings, onChange };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setCurrent(next);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  const panels: ReactNode[] = [
    <>
      <Group>
        <Choice
          label="Rows"
          value={settings.rows}
          options={rowCounts}
          format={shortCount}
          describe={count}
          onChange={(rows) => onChange({ rows })}
        />
        <Choice
          label="Columns"
          value={settings.columns}
          options={columnCounts}
          onChange={(columns) => onChange({ columns })}
        />
        <Choice
          label="Row height"
          value={settings.rowHeight}
          options={rowHeights}
          describe={(gap) => `${gap} px`}
          draw={(gap) => <RowLines gap={gap} />}
          onChange={(rowHeight) => onChange({ rowHeight })}
        />
        <Choice
          label="Table height"
          value={settings.height}
          options={heights}
          format={(value) => (value === "fit" ? "Fit" : value === "400" ? "400px" : value)}
          describe={(value) =>
            value === "fit"
              ? "Fit: as tall as the window allows"
              : value === "400"
                ? "400px"
                : `${value}: ${value.replace("vh", "%")} of the window`
          }
          onChange={(height) => onChange({ height })}
        />
        <Choice
          label="Theme"
          value={settings.theme}
          options={["default", "custom"] as const}
          format={(value) => (value === "default" ? "Default" : "Custom")}
          draw={(theme) => <Swatch theme={theme} />}
          onChange={(theme) => onChange({ theme })}
        />
        <Link
          href="/themes"
          className="ml-[6.5rem] inline-block py-1 text-[0.8125rem] font-medium text-link underline underline-offset-3"
        >
          Make your own theme
        </Link>
      </Group>
      <details className="pg-advanced min-w-0">
        <summary>
          Advanced
          <LineIcon name="chevron" />
        </summary>
        <p>
          Gridly draws only the cells in view, and a few spare ones so that scrolling stays smooth.
        </p>
        <Choice
          label="Draw columns"
          value={settings.columnVirtualization}
          options={columnVirtualizations}
          format={(value) => ({ auto: "Auto", on: "In view", off: "All" })[value]}
          onChange={(columnVirtualization) => onChange({ columnVirtualization })}
        />
        <Choice
          label="Spare rows"
          value={settings.overscan}
          options={overscans}
          onChange={(overscan) => onChange({ overscan })}
        />
        <Choice
          label="Spare columns"
          value={settings.columnOverscan}
          options={columnOverscans}
          onChange={(columnOverscan) => onChange({ columnOverscan })}
          disabled={!columnsAreVirtual(settings)}
        />
      </details>
    </>,
    <>
      <Group title="Whole table">
        {gridFeatures.map(([name, label, hint]) => (
          <Toggle
            key={name}
            name={name}
            label={label}
            hint={hint}
            disabled={name === "rowActions" && offForm}
            {...shared}
          />
        ))}
      </Group>
      <Group title="Every column">
        <div className="grid grid-cols-2 gap-x-3">
          {columnFeatures.map(([name, label]) => (
            <label
              key={name}
              className="flex min-h-11 cursor-pointer items-center gap-2 text-sm pointer-fine:min-h-8"
            >
              <input
                type="checkbox"
                className="size-4 cursor-[inherit] accent-primary"
                checked={settings[name]}
                onChange={(event) => onChange({ [name]: event.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>
      </Group>
    </>,
    <>
      <p className="text-[0.8125rem] text-muted-foreground md:max-lg:col-span-2">
        A pretend server, so you can see its errors in the table. Nothing leaves your browser.
      </p>
      <Group title="After each edit">
        <Toggle
          name="asyncEmail"
          label="Check emails"
          hint="Refuses one with “taken” in it"
          below
          disabled={offForm}
          {...shared}
        />
        <Choice
          label="Check takes"
          value={settings.latency}
          options={latencies}
          format={(value) => `${value / 1000}s`}
          onChange={(latency) => onChange({ latency })}
          disabled={offForm || !settings.asyncEmail}
        />
        <Choice
          label="Checks fail"
          value={settings.failRate}
          options={failRates}
          format={(value) => `${value}%`}
          onChange={(failRate) => onChange({ failRate })}
          disabled={offForm || !settings.asyncEmail}
        />
      </Group>
      <Group title="When you save">
        <Toggle
          name="serverErrors"
          label="Limit salaries"
          hint="Refuses any over $500,000"
          below
          disabled={offForm}
          {...shared}
        />
        <Toggle
          name="submitFails"
          label="Server is down"
          hint="Saving fails with a message"
          below
          disabled={offForm}
          {...shared}
        />
      </Group>
    </>,
  ];

  return (
    <div role="group" aria-label="Playground settings">
      <div className="flex items-center gap-1">
        <div
          role="tablist"
          aria-label="Settings"
          onKeyDown={handleKey}
          className="flex flex-1 gap-0.5 *:flex-auto md:max-lg:max-w-96"
        >
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-controls={`settings-panel-${tab.id}`}
              aria-selected={index === current}
              tabIndex={index === current ? 0 : -1}
              onClick={() => setCurrent(index)}
              className={cn(
                "flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-ring pointer-fine:h-9",
                index === current
                  ? "bg-secondary font-semibold [&>svg]:text-link"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LineIcon name={tab.icon} />
              {tab.label}
            </button>
          ))}
        </div>
        {action}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`settings-panel-${tab.id}`}
          aria-labelledby={`settings-tab-${tab.id}`}
          hidden={index !== current}
          className="mt-3 grid gap-x-10 gap-y-3 px-1 md:max-lg:grid-cols-2"
        >
          {panels[index]}
        </div>
      ))}
    </div>
  );
}
