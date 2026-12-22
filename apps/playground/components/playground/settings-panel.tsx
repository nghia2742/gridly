"use client";

import type { ReactNode } from "react";
import {
  columnCounts,
  columnFeatures,
  columnOverscans,
  columnVirtualizations,
  failRates,
  heights,
  latencies,
  overscans,
  rowCounts,
  rowHeights,
  type BooleanSetting,
  type PlaygroundSettings,
} from "./settings";

type Change = (next: Partial<PlaygroundSettings>) => void;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function Toggle({
  label,
  name,
  settings,
  onChange,
  disabled = false,
}: {
  label: string;
  name: BooleanSetting;
  settings: PlaygroundSettings;
  onChange: Change;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm has-disabled:cursor-default has-disabled:opacity-50">
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={settings[name]}
        disabled={disabled}
        onChange={(event) => onChange({ [name]: event.target.checked })}
      />
      {label}
    </label>
  );
}

function Choice<Value extends number | string>({
  label,
  value,
  options,
  format = String,
  onChange,
  disabled = false,
}: {
  label: string;
  value: Value;
  options: readonly Value[];
  format?: (value: Value) => string;
  onChange: (value: Value) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm has-disabled:opacity-50">
      <span>{label}</span>
      <select
        className="h-8 rounded-md border border-border bg-background px-2 text-sm"
        value={String(value)}
        disabled={disabled}
        onChange={(event) => {
          const picked = options.find((option) => String(option) === event.target.value);
          if (picked !== undefined) onChange(picked);
        }}
      >
        {options.map((option) => (
          <option key={String(option)} value={String(option)}>
            {format(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

const count = (value: number) => value.toLocaleString("en-US");

/** Every switch of the playground, grouped the way the docs are. */
export function SettingsPanel({
  settings,
  onChange,
}: {
  settings: PlaygroundSettings;
  onChange: Change;
}) {
  const offForm = !settings.editable;
  return (
    <div
      role="group"
      aria-label="Playground settings"
      className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4"
    >
      <Group title="Data and grid">
        <Choice
          label="Rows"
          value={settings.rows}
          options={rowCounts}
          format={count}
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
          format={(value) => `${value} px`}
          onChange={(rowHeight) => onChange({ rowHeight })}
        />
        <Choice
          label="Height"
          value={settings.height}
          options={heights}
          format={(value) => (value === "400" ? "400 px" : value)}
          onChange={(height) => onChange({ height })}
        />
        <Choice
          label="Overscan"
          value={settings.overscan}
          options={overscans}
          format={(value) => `${value} rows`}
          onChange={(overscan) => onChange({ overscan })}
        />
        <Choice
          label="Theme"
          value={settings.theme}
          options={["default", "custom"] as const}
          format={(value) => (value === "default" ? "Default" : "Custom tokens")}
          onChange={(theme) => onChange({ theme })}
        />
      </Group>

      <Group title="Column features">
        {columnFeatures.map(([name, label]) => (
          <Toggle key={name} name={name} label={label} settings={settings} onChange={onChange} />
        ))}
      </Group>

      <Group title="Save and server checks">
        <Toggle
          name="asyncEmail"
          label="Check emails on the server"
          settings={settings}
          onChange={onChange}
          disabled={offForm}
        />
        <Choice
          label="Check takes"
          value={settings.latency}
          options={latencies}
          format={(value) => `${value} ms`}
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
          name="serverErrors"
          label="Server rejects salaries over $500,000"
          settings={settings}
          onChange={onChange}
          disabled={offForm}
        />
        <Toggle
          name="submitFails"
          label="Saving fails"
          settings={settings}
          onChange={onChange}
          disabled={offForm}
        />
      </Group>

      <Group title="Display">
        <Choice
          label="Virtual columns"
          value={settings.columnVirtualization}
          options={columnVirtualizations}
          format={(value) => ({ auto: "Auto (from 30)", on: "On", off: "Off" })[value]}
          onChange={(columnVirtualization) => onChange({ columnVirtualization })}
        />
        <Choice
          label="Column overscan"
          value={settings.columnOverscan}
          options={columnOverscans}
          format={(value) => `${value} ${value === 1 ? "column" : "columns"}`}
          onChange={(columnOverscan) => onChange({ columnOverscan })}
          disabled={settings.columnVirtualization !== "on"}
        />
        <Toggle name="inspector" label="State inspector" settings={settings} onChange={onChange} />
        <Toggle name="csv" label="CSV import and export" settings={settings} onChange={onChange} />
        <Toggle name="code" label="Code for this setup" settings={settings} onChange={onChange} />
      </Group>
    </div>
  );
}
