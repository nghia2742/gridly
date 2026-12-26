"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LiveCodeBlock } from "@/components/docs/live-code-block";
import { LineIcon } from "@/components/line-icon";
import { Choice } from "@/components/playground/settings-panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PresetThumb } from "./preset-thumb";
import {
  accents,
  cellFills,
  colorNames,
  contrastChecks,
  darkModes,
  defaultTheme,
  densities,
  fonts,
  headers,
  lineWeights,
  modes,
  paletteOf,
  presets,
  radii,
  readTheme,
  rowHeightOf,
  sameTheme,
  scopes,
  shuffled,
  themeCss,
  toneNames,
  writeTheme,
  type ColorName,
  type CssTarget,
  type Mode,
  type ThemeConfig,
} from "./theme";
import { ThemePreview } from "./theme-preview";

const labels: Record<string, string> = {
  both: "Light and dark",
  app: "My app's",
  one: "One grid",
  all: "Every grid",
  class: ".dark class",
};
const label = (value: string) => labels[value] ?? value.charAt(0).toUpperCase() + value.slice(1);

const colorLabels: Record<ColorName, string> = {
  bg: "Cells",
  text: "Text",
  muted: "Secondary text",
  border: "Lines",
  "header-bg": "Header",
  "header-text": "Header text",
  "row-hover-bg": "Row under the pointer",
  "active-ring": "Active cell",
  "control-bg": "Menus and editors",
  "control-border": "Control borders",
  error: "Errors",
  "changed-marker": "Changed cell mark",
};

const views = ["both", ...modes] as const;
type View = (typeof views)[number];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const swatch = cn(
  "h-10 cursor-pointer rounded-md border border-foreground/20 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground",
  focusRing,
);

/** Copies `text()` and says so in its own label. */
function CopyAction({
  children,
  text,
  variant,
}: {
  children: string;
  text: () => string;
  variant?: "secondary";
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Button
      type="button"
      {...(variant ? { variant } : {})}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text());
          setStatus("copied");
        } catch {
          setStatus("failed");
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setStatus("idle"), 2000);
      }}
    >
      <span aria-live="polite">
        {status === "idle" ? children : status === "copied" ? "Copied" : "Copy failed"}
      </span>
    </Button>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-card p-4">
      <h2 className="mb-3 text-[0.9375rem] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function ColorInput({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (color: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn("h-8 w-11 cursor-pointer rounded-md border bg-transparent", focusRing)}
      />
      {children}
    </label>
  );
}

/** Every base color of one mode, for the ones the choices do not get right. */
function EveryColor({
  theme,
  onChange,
}: {
  theme: ThemeConfig;
  onChange: (custom: ThemeConfig["custom"]) => void;
}) {
  const [mode, setMode] = useState<Mode>("light");
  const colors = paletteOf(theme, mode);
  const custom = theme.custom[mode];
  const changed = modes.reduce((sum, name) => sum + Object.keys(theme.custom[name]).length, 0);
  return (
    <details className="group rounded-lg bg-card p-4">
      <summary
        className={cn(
          "flex cursor-pointer items-center gap-2 rounded-sm text-[0.9375rem] font-semibold select-none",
          focusRing,
        )}
      >
        Every color
        {changed > 0 ? (
          <span className="font-medium text-muted-foreground">{changed} changed</span>
        ) : null}
        <LineIcon name="chevron" className="ml-auto transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3">
        <Choice label="Palette" value={mode} options={modes} format={label} onChange={setMode} />
        <ul>
          {colorNames.map((name) => (
            <li key={name} className="flex items-center justify-between gap-2">
              <ColorInput
                value={colors[name]}
                onChange={(color) =>
                  onChange({ ...theme.custom, [mode]: { ...custom, [name]: color } })
                }
              >
                {colorLabels[name]}
              </ColorInput>
              {custom[name] === undefined ? (
                <code className="text-[0.8125rem] text-muted-foreground">{colors[name]}</code>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`Undo ${colorLabels[name]}`}
                  onClick={() => {
                    const rest = { ...custom };
                    delete rest[name];
                    onChange({ ...theme.custom, [mode]: rest });
                  }}
                >
                  Undo
                </Button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

function ContrastResult({ theme }: { theme: ThemeConfig }) {
  const checks = contrastChecks(theme);
  const failed = checks.filter((check) => check.ratio < check.needed);
  return (
    <div className="px-1 text-sm">
      <p
        role="status"
        className={cn("flex items-center gap-1.5 font-medium", failed.length && "text-destructive")}
      >
        <LineIcon name={failed.length > 0 ? "check" : "status"} />
        {failed.length > 0
          ? `${failed.length} of ${checks.length} contrast checks fail`
          : `All ${checks.length} contrast checks pass`}
      </p>
      {failed.length > 0 ? (
        <ul aria-label="Failed contrast checks" className="mt-2 flex flex-col gap-1.5">
          {failed.map(({ mode, label: part, color, background, ratio, needed }) => (
            <li key={mode + part} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="rounded-sm border px-2 font-semibold"
                style={{ color, background }}
              >
                Aa
              </span>
              {/* Rounded down, so 4.49 does not read as the 4.5 it misses. */}
              {`${part}, ${mode}: ${(Math.floor(ratio * 10) / 10).toFixed(1)} to 1, needs ${needed}`}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ThemeBuilder() {
  const [theme, setTheme] = useState(defaultTheme);
  /** `null` until the window width is known: both grids side by side, or one on a small screen. */
  const [view, setView] = useState<View | null>(null);
  const [target, setTarget] = useState<CssTarget>({ scope: "one", dark: "class" });
  const css = useMemo(() => themeCss(theme, target), [theme, target]);

  // The theme comes from the address after the first render, so the server and the browser agree.
  useEffect(() => {
    setTheme(readTheme(window.location.search));
    setView(window.matchMedia("(min-width: 64rem)").matches ? "both" : "light");
  }, []);

  // Late, because dragging in a color picker changes the theme faster than Safari allows
  // an address to change.
  useEffect(() => {
    // Nothing to write on arrival, so other parameters of the address stay.
    if (sameTheme(theme, readTheme(window.location.search))) return;
    const timer = setTimeout(() => {
      const { pathname, hash } = window.location;
      window.history.replaceState(null, "", `${pathname}${writeTheme(theme)}${hash}`);
    }, 300);
    return () => clearTimeout(timer);
  }, [theme]);

  const change = (next: Partial<ThemeConfig>) => setTheme((current) => ({ ...current, ...next }));
  const accentOf = (mode: Mode) => paletteOf(theme, mode)["active-ring"];
  const shown = view === null || view === "both" ? modes : [view];

  return (
    <>
      {/* Spans the page, not this column: it is placed against the page's wrapper. */}
      <div
        aria-hidden="true"
        className="theme-backdrop"
        style={
          { "--accent-light": accentOf("light"), "--accent-dark": accentOf("dark") } as CSSProperties
        }
      >
        <i />
        <i />
        <i />
      </div>
      <header className="flex flex-wrap items-end justify-between gap-4 px-2 pt-3 pb-1">
        <div>
          <h1 className="text-[clamp(2.25rem,4vw,3rem)] leading-none font-bold tracking-[-0.04em]">
            Theme builder
          </h1>
          <p className="mt-2 text-[1.0625rem] text-muted-foreground">
            Pick a look, adjust it on a real grid, copy the CSS.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-auto">
          <Button type="button" variant="secondary" onClick={() => setTheme(shuffled(theme))}>
            Shuffle
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={sameTheme(theme, defaultTheme)}
            onClick={() => setTheme(defaultTheme)}
          >
            Reset
          </Button>
          <CopyAction
            variant="secondary"
            text={() => `${window.location.origin}${window.location.pathname}${writeTheme(theme)}`}
          >
            Copy link
          </CopyAction>
          <CopyAction text={() => css}>Copy CSS</CopyAction>
        </div>
      </header>

      <div
        role="group"
        aria-label="Presets"
        className="-mx-2 flex gap-2 overflow-x-auto px-2 py-2 sm:-mx-3 sm:px-3 lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0"
      >
        {presets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            aria-pressed={sameTheme(preset.theme, theme)}
            onClick={() => setTheme(preset.theme)}
            className={cn(
              "w-36 shrink-0 cursor-pointer rounded-lg bg-card p-2.5 text-left text-sm font-medium aria-pressed:ring-2 aria-pressed:ring-primary lg:w-auto",
              focusRing,
            )}
          >
            <PresetThumb theme={preset.theme} />
            <span className="mt-1.5 block">{preset.name}</span>
          </button>
        ))}
      </div>

      {/* On phones: the preview, the settings, then the CSS. */}
      <div className="grid gap-2 lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <section aria-label="Preview" className="min-w-0 rounded-lg bg-card p-3 lg:col-start-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 [&>*:first-child]:border-t-0">
            <Choice
              label="Show"
              value={view ?? "both"}
              options={views}
              format={label}
              onChange={setView}
            />
            <ContrastResult theme={theme} />
          </div>
          <div className={cn("grid gap-2", shown.length > 1 && "lg:grid-cols-2")}>
            {shown.map((mode) => (
              <ThemePreview
                key={mode}
                mode={mode}
                theme={theme}
                className={view === null && mode === "dark" ? "max-lg:hidden" : undefined}
              />
            ))}
          </div>
          <p className="mt-2 px-1 text-sm text-muted-foreground">
            These are real grids: edit, sort, select, open a column menu.
          </p>
        </section>

        <div className="flex min-w-0 flex-col gap-2 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Panel title="Accent">
            <div role="group" aria-label="Accent colors" className="grid grid-cols-8 gap-1.5">
              {accents.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Accent ${color}`}
                  aria-pressed={theme.accent === color}
                  style={{ background: color }}
                  onClick={() => change({ accent: color })}
                  className={swatch}
                />
              ))}
            </div>
            <div className="mt-2">
              <ColorInput value={theme.accent} onChange={(accent) => change({ accent })}>
                Your color
              </ColorInput>
            </div>
            <p className="text-sm text-muted-foreground">
              {modes.map((mode) => (
                <span key={mode} className="mr-3 inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-xs"
                    style={{ background: accentOf(mode) }}
                  />
                  {label(mode)}
                </span>
              ))}
              {accentOf("light") === theme.accent
                ? "The dark one is made for you."
                : "Darkened for the light grid, so it can be read."}
            </p>
          </Panel>

          <Panel title="Greys">
            <div role="group" aria-label="Greys" className="grid grid-cols-6 gap-1.5">
              {toneNames.map((tone) => (
                <div key={tone} className="flex flex-col gap-1 text-center text-[0.8125rem]">
                  <button
                    type="button"
                    aria-label={label(tone)}
                    aria-pressed={theme.tone === tone}
                    style={{
                      background: paletteOf({ ...defaultTheme, tone }, "light")["control-border"],
                    }}
                    onClick={() => change({ tone })}
                    className={swatch}
                  />
                  <span aria-hidden="true">{label(tone)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <Choice
                label="Cells"
                value={theme.cells}
                options={cellFills}
                format={label}
                onChange={(cells) => change({ cells })}
              />
            </div>
          </Panel>

          <Panel title="Shape">
            <Choice
              label="Header"
              value={theme.header}
              options={headers}
              format={label}
              onChange={(header) => change({ header })}
            />
            <Choice
              label="Lines"
              value={theme.lines}
              options={lineWeights}
              format={label}
              onChange={(lines) => change({ lines })}
            />
            <Choice
              label="Rows"
              value={theme.density}
              options={densities}
              format={label}
              onChange={(density) => change({ density })}
            />
            <Choice
              label="Corners"
              value={theme.radius}
              options={radii}
              onChange={(radius) => change({ radius })}
            />
            <Choice
              label="Font"
              value={theme.font}
              options={fonts}
              format={label}
              onChange={(font) => change({ font })}
            />
          </Panel>

          <EveryColor theme={theme} onChange={(custom) => change({ custom })} />
        </div>

        <section aria-label="CSS" className="min-w-0 rounded-lg bg-card p-3 lg:col-start-2">
          <div className="flex flex-wrap gap-x-8 px-1 *:border-t-0 max-sm:*:w-full">
            <Choice
              label="Use it for"
              value={target.scope}
              options={scopes}
              format={label}
              onChange={(scope) => setTarget({ ...target, scope })}
            />
            <Choice
              label="Dark mode"
              value={target.dark}
              options={darkModes}
              format={label}
              onChange={(dark) => setTarget({ ...target, dark })}
            />
          </div>
          <p className="px-1 pt-1 pb-3">
            Import it after Gridly&apos;s stylesheet
            {target.scope === "one" ? (
              <>
                {" "}
                and set <code>className=&quot;my-grid&quot;</code>
              </>
            ) : null}
            .
            {theme.density === defaultTheme.density ? null : (
              <>
                {" "}
                For these rows, also set <code>{`rowHeight={${rowHeightOf(theme)}}`}</code>.
              </>
            )}
          </p>
          <LiveCodeBlock title="my-grid.css" code={css} className="max-h-[28rem] overflow-y-auto" />
          <p className="px-1 pt-3 text-sm text-muted-foreground">
            On shadcn/ui?{" "}
            <Link
              href="/docs/theming#shadcn-ui"
              className="font-medium text-link underline underline-offset-3"
            >
              One import
            </Link>{" "}
            gives the grid your app&apos;s colors instead.
          </p>
        </section>
      </div>
    </>
  );
}
