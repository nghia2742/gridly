import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { modes, paletteOf, type Mode, type ThemeConfig } from "./theme";

/** What a drawing shows: the part of the grid its choice changes. */
export type Part = "header" | "lines" | "density" | "radius" | "font" | "tone";

const W = 64;
const H = 44;
const rowSteps = { compact: 7, normal: 10.5, roomy: 16 };
const families = {
  system: "system-ui, sans-serif",
  app: "var(--font-sans)",
  mono: "ui-monospace, monospace",
};

function Drawing({ theme, mode, part }: { theme: ThemeConfig; mode: Mode; part: Part }) {
  const colors = paletteOf(theme, mode);
  const frame = { stroke: colors.border, strokeWidth: 1 };
  if (part === "font") {
    return (
      <>
        <rect width={W} height={H} fill={colors.bg} />
        <text
          x={W / 2}
          y={30}
          textAnchor="middle"
          fontSize={22}
          fontWeight={500}
          fill={colors.text}
          style={{ fontFamily: families[theme.font] }}
        >
          Ag
        </text>
      </>
    );
  }
  if (part === "radius") {
    // The top left corner of a grid, enlarged.
    const r = theme.radius * 1.75;
    const edge = `M14 ${H + 2}V${12 + r}Q14 12 ${14 + r} 12H${W + 2}`;
    return (
      <>
        <rect width={W} height={H} fill={colors["row-hover-bg"]} />
        <path d={`${edge}V${H + 2}Z`} fill={colors.bg} />
        <path d={edge} fill="none" stroke={colors["active-ring"]} strokeWidth={2.5} />
      </>
    );
  }
  const head = part === "header" ? 17 : 11;
  const step = part === "density" ? rowSteps[theme.density] : 13.5;
  const rows: number[] = [];
  for (let y = head; y < H; y += step) rows.push(y);
  return (
    <>
      <rect width={W} height={H} fill={colors.bg} />
      <rect
        width={W}
        height={head}
        fill={part === "tone" ? colors["control-border"] : colors["header-bg"]}
      />
      {part === "tone" ? (
        <rect y={head} width={W / 2} height={H} fill={colors["header-bg"]} />
      ) : null}
      {part === "tone" ? null : (
        <>
          <path
            d={`M7 ${head / 2}h15M39 ${head / 2}h12`}
            stroke={colors["header-text"]}
            strokeWidth={3}
          />
          <path d={`M32 0V${H}${rows.map((y) => `M0 ${y}H${W}`).join("")}`} {...frame} />
          <path
            d={rows
              .filter((y) => y + step / 2 < H - 1)
              .map(
                (y, i) =>
                  `M7 ${y + step / 2}h${i % 2 ? 12 : 17}M39 ${y + step / 2}h${i % 2 ? 16 : 10}`,
              )
              .join("")}
            stroke={colors.text}
            strokeOpacity={0.45}
            strokeWidth={2.5}
          />
        </>
      )}
    </>
  );
}

const shows = { light: "block dark:hidden", dark: "hidden dark:block" };

/** One choice of the theme. Each option is drawn in the theme it would give. */
export function TileChoice<Value extends number | string>({
  label,
  name,
  part,
  theme,
  value,
  options,
  format,
  onChange,
  children,
}: {
  label: string;
  name: string;
  part: Part;
  theme: (value: Value) => ThemeConfig;
  value: Value;
  options: readonly Value[];
  format: (value: string) => string;
  onChange: (value: Value) => void;
  children?: ReactNode;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div
        className="grid gap-x-2 gap-y-2.5"
        style={{
          gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        }}
      >
        {options.map((option) => (
          <label key={option} className="group/tile cursor-pointer text-center">
            <input
              type="radio"
              name={`theme-${name}`}
              checked={option === value}
              onChange={() => onChange(option)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "block overflow-hidden rounded-md border border-foreground/15 transition-shadow duration-150 group-hover/tile:border-foreground/40",
                "peer-checked:border-transparent peer-checked:ring-2 peer-checked:ring-foreground",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring",
              )}
            >
              {modes.map((mode) => (
                <svg
                  key={mode}
                  aria-hidden="true"
                  viewBox={`0 0 ${W} ${H}`}
                  preserveAspectRatio="xMidYMid slice"
                  className={cn("h-10 w-full", shows[mode])}
                >
                  <Drawing theme={theme(option)} mode={mode} part={part} />
                </svg>
              ))}
            </span>
            <span className="mt-1 block text-[0.8125rem] text-muted-foreground peer-checked:font-semibold peer-checked:text-foreground">
              {part === "radius" ? `${option} px` : format(String(option))}
            </span>
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}

/** A preset as one row of a grid in its own theme: its light half, then its dark half. */
export function PresetRow({ name, theme }: { name: string; theme: ThemeConfig }) {
  return (
    <span
      className="grid grid-cols-[3fr_2fr] overflow-hidden"
      style={{
        borderRadius: Math.max(theme.radius, 2),
        fontFamily: families[theme.font === "mono" ? "mono" : "app"],
      }}
    >
      {modes.map((mode) => {
        const colors = paletteOf(theme, mode);
        return (
          <span key={mode} className="block" style={{ background: colors.bg }}>
            <span
              className="block h-3"
              style={{
                background: colors["header-bg"],
                boxShadow: `inset 0 -1px ${colors.border}`,
              }}
            />
            <span
              className="flex h-9 items-center px-2.5 text-sm font-semibold"
              style={{ color: colors.text }}
            >
              {mode === "light" ? (
                name
              ) : (
                <span
                  aria-hidden="true"
                  className="relative -mx-1 h-6 flex-1"
                  style={{
                    background: colors.selection,
                    boxShadow: `inset 0 0 0 2px ${colors["active-ring"]}`,
                  }}
                />
              )}
            </span>
          </span>
        );
      })}
    </span>
  );
}
