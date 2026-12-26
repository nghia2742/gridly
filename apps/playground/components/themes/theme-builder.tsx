"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LiveCodeBlock } from "@/components/docs/live-code-block";
import { LineIcon } from "@/components/line-icon";
import { Choice } from "@/components/playground/settings-panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  accents,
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
import { luminance } from "./color";
import { ThemePreview } from "./theme-preview";
import { PresetRow, TileChoice } from "./theme-tiles";

const labels: Record<string, string> = {
  both: "Both",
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

/** Both grids fit in the window together, so a change shows in light and dark at once. */
const stageHeight = (count: number) =>
  count > 1
    ? "clamp(220px, calc((100dvh - 334px) / 2), 372px)"
    : "clamp(400px, calc(100dvh - 272px), 760px)";

const views = ["both", ...modes] as const;
type View = (typeof views)[number];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const swatch =
  "h-9 cursor-pointer rounded-md border border-foreground/15 transition-transform duration-150 active:scale-95 motion-reduce:transition-none";
const picked = "ring-2 ring-foreground ring-offset-2 ring-offset-card";

const noCustom: ThemeConfig["custom"] = { light: {}, dark: {} };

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
    <details className="group border-t pt-4">
      <summary
        className={cn(
          "flex cursor-pointer items-center gap-2 rounded-sm text-sm font-semibold select-none",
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
  const [small, setSmall] = useState(false);
  const [target, setTarget] = useState<CssTarget>({ scope: "one", dark: "class" });
  const css = useMemo(() => themeCss(theme, target), [theme, target]);

  // The theme comes from the address after the first render, so the server and the browser agree.
  useEffect(() => {
    setTheme(readTheme(window.location.search));
    const wide = window.matchMedia("(min-width: 64rem)").matches;
    setView(wide ? "both" : "light");
    setSmall(!wide);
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
  const ownAccent = !accents.includes(theme.accent);
  const shown = view === null || view === "both" ? modes : [view];

  return (
    <>
      {/* Spans the page, not this column: it is placed against the page's wrapper. */}
      <div
        aria-hidden="true"
        className="theme-backdrop"
        style={
          {
            "--accent-light": accentOf("light"),
            "--accent-dark": accentOf("dark"),
          } as CSSProperties
        }
      />
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-1 pt-3 pb-2">
        <h1 className="text-[clamp(2rem,3.4vw,2.75rem)] leading-none font-bold tracking-[-0.04em]">
          Theme builder
        </h1>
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

      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] xl:grid-cols-[184px_minmax(0,1fr)_320px] xl:grid-rows-1">
        <div
          role="group"
          aria-label="Presets"
          className="flex min-w-0 gap-2 overflow-x-auto rounded-lg bg-card p-3 lg:col-start-1 xl:sticky xl:top-(--header-height) xl:flex-col xl:self-start xl:overflow-visible"
        >
          {presets.map((preset) => {
            const current = sameTheme(preset.theme, theme);
            return (
              <button
                key={preset.name}
                type="button"
                aria-label={preset.name}
                aria-pressed={current}
                onClick={() => setTheme(preset.theme)}
                className={cn(
                  "w-36 shrink-0 cursor-pointer rounded-lg border border-foreground/15 p-1 text-left hover:border-foreground/40 xl:w-auto",
                  current && "border-transparent ring-2 ring-foreground hover:border-transparent",
                  focusRing,
                )}
              >
                <PresetRow name={preset.name} theme={preset.theme} />
              </button>
            );
          })}
        </div>

        <section
          aria-label="Preview"
          className="z-10 flex min-w-0 flex-col overflow-hidden rounded-lg bg-card sticky top-(--header-height) self-start lg:col-start-1 xl:col-start-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 px-3 py-1.5 sm:px-5 *:border-t-0!">
            <Choice
              label="Show"
              value={view ?? "both"}
              options={views}
              format={label}
              onChange={setView}
            />
            <ContrastResult theme={theme} />
          </div>
          <div className="flex flex-1 flex-col *:flex-1">
            {shown.map((mode) => (
              <ThemePreview
                key={mode}
                mode={mode}
                theme={theme}
                height={small ? 180 : stageHeight(shown.length)}
                className={view === null && mode === "dark" ? "max-lg:hidden" : undefined}
              />
            ))}
          </div>
        </section>

        <div
          role="group"
          aria-label="Settings"
          className="flex min-w-0 flex-col gap-4 rounded-lg bg-card p-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3 xl:row-span-1"
        >
          <div>
            <h2 className="mb-2.5 text-sm font-semibold">Accent</h2>
            <div role="group" aria-label="Accent colors" className="grid grid-cols-5 gap-2.5">
              {accents.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Accent ${color}`}
                  aria-pressed={theme.accent === color}
                  style={{ background: color }}
                  onClick={() => change({ accent: color })}
                  className={cn(swatch, theme.accent === color && picked, focusRing)}
                />
              ))}
              <label
                className={cn(
                  swatch,
                  "relative col-span-2 flex items-center justify-center text-[0.8125rem] font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                  ownAccent && [picked, "border-transparent"],
                )}
                style={
                  ownAccent
                    ? {
                        background: theme.accent,
                        color: luminance(theme.accent) > 0.3 ? "#111" : "#fff",
                      }
                    : undefined
                }
              >
                Your color
                <input
                  type="color"
                  value={theme.accent}
                  onChange={(event) => change({ accent: event.target.value })}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </label>
            </div>
            {accentOf("light") === theme.accent ? null : (
              <p className="mt-2 text-[0.8125rem] text-muted-foreground">
                Darkened for the light grid, so it can be read.
              </p>
            )}
          </div>

          <TileChoice
            label="Greys"
            name="tone"
            part="tone"
            theme={(tone) => ({ ...theme, tone, header: "soft", custom: noCustom })}
            value={theme.tone}
            options={toneNames}
            format={label}
            onChange={(tone) => change({ tone })}
          >
            <label className="mt-1 flex min-h-9 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={theme.cells === "tinted"}
                onChange={(event) => change({ cells: event.target.checked ? "tinted" : "plain" })}
                className="size-4 accent-primary"
              />
              Tint the cells too
            </label>
          </TileChoice>
          <TileChoice
            label="Header"
            name="header"
            part="header"
            theme={(header) => ({ ...theme, header })}
            value={theme.header}
            options={headers}
            format={label}
            onChange={(header) => change({ header })}
          />
          <TileChoice
            label="Lines"
            name="lines"
            part="lines"
            theme={(lines) => ({ ...theme, lines })}
            value={theme.lines}
            options={lineWeights}
            format={label}
            onChange={(lines) => change({ lines })}
          />
          <TileChoice
            label="Row height"
            name="density"
            part="density"
            theme={(density) => ({ ...theme, density })}
            value={theme.density}
            options={densities}
            format={label}
            onChange={(density) => change({ density })}
          />
          <TileChoice
            label="Corners"
            name="radius"
            part="radius"
            theme={(radius) => ({ ...theme, radius })}
            value={theme.radius}
            options={radii}
            format={label}
            onChange={(radius) => change({ radius })}
          />
          <TileChoice
            label="Font"
            name="font"
            part="font"
            theme={(font) => ({ ...theme, font })}
            value={theme.font}
            options={fonts}
            format={label}
            onChange={(font) => change({ font })}
          />
          <EveryColor theme={theme} onChange={(custom) => change({ custom })} />
        </div>
      </div>

      <section
        aria-label="CSS"
        className="grid min-w-0 gap-x-8 gap-y-4 rounded-lg bg-card p-4 sm:p-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]"
      >
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-[-0.02em]">Use this theme</h2>
          <p className="mt-2 mb-3 leading-relaxed">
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
          <Choice
            label="For"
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
          <p className="pt-3 text-sm text-muted-foreground">
            On shadcn/ui?{" "}
            <Link
              href="/docs/theming#shadcn-ui"
              className="font-medium text-link underline underline-offset-3"
            >
              One import
            </Link>{" "}
            gives the grid your app&apos;s colors instead.
          </p>
        </div>
        <LiveCodeBlock title="my-grid.css" code={css} className="max-h-[22rem] overflow-y-auto" />
      </section>
    </>
  );
}
