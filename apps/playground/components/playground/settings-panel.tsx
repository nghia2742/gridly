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

const row =
  "flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t py-1.5 text-sm";

function Name({ label, hint }: { label: string; hint?: string | undefined }) {
  return (
    <span>
      {label}
      {hint ? (
        <span aria-hidden="true" className="block text-[0.8125rem] text-muted-foreground">
          {hint}
        </span>
      ) : null}
    </span>
  );
}

function Toggle({
  label,
  hint,
  name,
  settings,
  onChange,
  disabled = false,
}: {
  label: string;
  hint?: string;
  name: BooleanSetting;
  settings: PlaygroundSettings;
  onChange: Change;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(row, "cursor-pointer has-disabled:cursor-default has-disabled:opacity-50")}
    >
      <Name label={label} hint={hint} />
      <input
        type="checkbox"
        role="switch"
        className="settings-switch"
        checked={settings[name]}
        disabled={disabled}
        onChange={(event) => onChange({ [name]: event.target.checked })}
      />
    </label>
  );
}

/** One of a few values, all in view. */
export function Choice<Value extends number | string>({
  label,
  hint,
  value,
  options,
  format = String,
  onChange,
  disabled = false,
  link,
}: {
  label: string;
  hint?: string;
  /** A page that goes further than these choices. */
  link?: { href: string; label: string };
  value: Value;
  options: readonly Value[];
  format?: (value: Value) => string;
  onChange: (value: Value) => void;
  disabled?: boolean;
}) {
  const name = useId();
  return (
    <div className={cn(row, disabled && "opacity-50")}>
      <span>
        <Name label={label} hint={hint} />
        {link ? (
          <Link
            href={link.href}
            className="block text-[0.8125rem] font-medium text-link underline underline-offset-3"
          >
            {link.label}
          </Link>
        ) : null}
      </span>
      <div role="radiogroup" aria-label={label} className="flex rounded-full bg-background p-[3px]">
        {options.map((option) => (
          <label
            key={String(option)}
            className={cn(
              "relative flex h-10 min-w-10 items-center justify-center rounded-full px-3 whitespace-nowrap text-muted-foreground has-checked:bg-primary has-checked:font-semibold has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring sm:pointer-fine:h-8 sm:pointer-fine:min-w-8",
              !disabled && "cursor-pointer hover:not-has-checked:text-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              className="absolute inset-0 cursor-[inherit] opacity-0"
              value={String(option)}
              checked={option === value}
              disabled={disabled}
              onChange={() => onChange(option)}
            />
            {format(option)}
          </label>
        ))}
      </div>
    </div>
  );
}

const count = (value: number) => value.toLocaleString("en-US");

const tabs: Array<{ id: string; label: string; icon: LineIconName }> = [
  { id: "table", label: "Table", icon: "rows" },
  { id: "features", label: "Features", icon: "columns" },
  { id: "server", label: "Server", icon: "send" },
  { id: "display", label: "Display", icon: "sliders" },
];

/** Every switch of the playground, one group at a time. */
export function SettingsPanel({
  settings,
  onChange,
}: {
  settings: PlaygroundSettings;
  onChange: Change;
}) {
  const [current, setCurrent] = useState(0);
  const offForm = !settings.editable;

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
      <Choice
        label="Rows"
        hint="People in the table"
        value={settings.rows}
        options={rowCounts}
        format={count}
        onChange={(rows) => onChange({ rows })}
      />
      <Choice
        label="Columns"
        hint="People, then numbers"
        value={settings.columns}
        options={columnCounts}
        onChange={(columns) => onChange({ columns })}
      />
      <Choice
        label="Row height"
        value={settings.rowHeight}
        options={rowHeights}
        format={(value) => `${value} px`}
        onChange={(rowHeight) => onChange({ rowHeight })}
      />
      <Choice
        label="Table height"
        hint="Percent of the window"
        value={settings.height}
        options={heights}
        format={(value) => (value === "400" ? "400 px" : value.replace("vh", "%"))}
        onChange={(height) => onChange({ height })}
      />
      <Choice
        label="Theme"
        link={{ href: "/themes", label: "Make your own" }}
        value={settings.theme}
        options={["default", "custom"] as const}
        format={(value) => (value === "default" ? "Default" : "Custom")}
        onChange={(theme) => onChange({ theme })}
      />
      <Choice
        label="Extra rows"
        hint="Drawn outside the view"
        value={settings.overscan}
        options={overscans}
        onChange={(overscan) => onChange({ overscan })}
      />
    </>,
    <>
      {gridFeatures.map(([name, label, hint]) => (
        <Toggle
          key={name}
          name={name}
          label={label}
          hint={hint}
          settings={settings}
          onChange={onChange}
          disabled={name === "rowActions" && offForm}
        />
      ))}
      {columnFeatures.map(([name, label]) => (
        <Toggle key={name} name={name} label={label} settings={settings} onChange={onChange} />
      ))}
    </>,
    <>
      <Toggle
        name="asyncEmail"
        label="Check emails"
        hint="Finds one already in use"
        settings={settings}
        onChange={onChange}
        disabled={offForm}
      />
      <Toggle
        name="serverErrors"
        label="Reject salaries over $500,000"
        settings={settings}
        onChange={onChange}
        disabled={offForm}
      />
      <Choice
        label="Check takes"
        value={settings.latency}
        options={latencies}
        format={(value) => `${value / 1000} s`}
        onChange={(latency) => onChange({ latency })}
        disabled={offForm || !settings.asyncEmail}
      />
      <Choice
        label="Checks that fail"
        value={settings.failRate}
        options={failRates}
        format={(value) => `${value}%`}
        onChange={(failRate) => onChange({ failRate })}
        disabled={offForm || !settings.asyncEmail}
      />
      <Toggle
        name="submitFails"
        label="Saving fails"
        hint="Try the error message"
        settings={settings}
        onChange={onChange}
        disabled={offForm}
      />
    </>,
    <>
      <Choice
        label="Draw only visible columns"
        hint="Auto starts at 30"
        value={settings.columnVirtualization}
        options={columnVirtualizations}
        format={(value) => ({ auto: "Auto", on: "On", off: "Off" })[value]}
        onChange={(columnVirtualization) => onChange({ columnVirtualization })}
      />
      <Choice
        label="Extra columns"
        hint="Drawn outside the view"
        value={settings.columnOverscan}
        options={columnOverscans}
        onChange={(columnOverscan) => onChange({ columnOverscan })}
        disabled={!columnsAreVirtual(settings)}
      />
      <Toggle name="inspector" label="State inspector" settings={settings} onChange={onChange} />
      <Toggle name="csv" label="CSV import and export" settings={settings} onChange={onChange} />
    </>,
  ];

  return (
    <div role="group" aria-label="Playground settings">
      <div
        role="tablist"
        aria-label="Settings"
        onKeyDown={handleKey}
        className="grid grid-cols-4 gap-1 rounded-xl bg-background p-1"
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
              "flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-xs sm:min-h-10 sm:flex-row sm:gap-2 sm:text-sm",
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
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`settings-panel-${tab.id}`}
          aria-labelledby={`settings-tab-${tab.id}`}
          hidden={index !== current}
          // The first row of each column needs no line above it.
          className="mt-2 grid gap-x-10 *:first:border-t-0 md:grid-cols-2 md:*:nth-2:border-t-0"
        >
          {panels[index]}
        </div>
      ))}
    </div>
  );
}
