import { contrast, lch, luminance, mix, readable, toLch } from "./color";

/** Turns a few choices into a light and a dark palette for Gridly, and those into CSS. */

export type Mode = "light" | "dark";
export const modes: readonly Mode[] = ["light", "dark"];

/* ---- What people choose ---- */

/** Hue and strength of the greys. `cool` is Gridly's own. */
export const tones = {
  cool: { hue: 255, strength: 1 },
  gray: { hue: 0, strength: 0 },
  warm: { hue: 80, strength: 1.3 },
  green: { hue: 165, strength: 1.6 },
  rose: { hue: 10, strength: 1.4 },
  violet: { hue: 295, strength: 1.7 },
};
export type Tone = keyof typeof tones;
export const toneNames = Object.keys(tones) as Tone[];

export const cellFills = ["plain", "tinted"] as const;
export const headers = ["plain", "soft", "tint", "solid"] as const;
export const lineWeights = ["light", "normal", "strong"] as const;
export const densities = ["compact", "normal", "roomy"] as const;
export const radii = [0, 4, 8, 12] as const;
export const fonts = ["system", "app", "mono"] as const;

/** The colors Gridly ships, by token name without `--gridly-color-`. The other colors are mixed from them. */
export const shippedColors = {
  light: {
    bg: "#ffffff",
    text: "#25292f",
    muted: "#5f646a",
    border: "#d9dfe6",
    "header-bg": "#e6ecf3",
    "header-text": "#12161b",
    "row-hover-bg": "#edf3fb",
    "active-ring": "#2c57cd",
    "control-bg": "#ffffff",
    "control-border": "#b2b8bf",
    error: "#b71824",
    "changed-marker": "#c8800d",
  },
  dark: {
    bg: "#12161b",
    text: "#dfe5ed",
    muted: "#a6abb2",
    border: "#31363c",
    "header-bg": "#23272c",
    "header-text": "#f0f6fd",
    "row-hover-bg": "#1d2126",
    "active-ring": "#76a1ff",
    "control-bg": "#191d23",
    "control-border": "#51565c",
    error: "#f97770",
    "changed-marker": "#eba941",
  },
};
export type ColorName = keyof typeof shippedColors.light;
export const colorNames = Object.keys(shippedColors.light) as ColorName[];
type Colors = Record<ColorName, string>;

export interface ThemeConfig {
  accent: string;
  tone: Tone;
  cells: (typeof cellFills)[number];
  header: (typeof headers)[number];
  lines: (typeof lineWeights)[number];
  density: (typeof densities)[number];
  radius: (typeof radii)[number];
  font: (typeof fonts)[number];
  /** Colors set by hand; they win over what the choices give. */
  custom: Record<Mode, Partial<Colors>>;
}

export const defaultTheme: ThemeConfig = {
  accent: shippedColors.light["active-ring"],
  tone: "cool",
  cells: "plain",
  header: "soft",
  lines: "normal",
  density: "normal",
  radius: 4,
  font: "system",
  custom: { light: {}, dark: {} },
};

const preset = (name: string, change: Partial<ThemeConfig>) => ({
  name,
  theme: { ...defaultTheme, ...change },
});

export const presets = [
  preset("Gridly", {}),
  preset("Graphite", { accent: "#1f1f1f", tone: "gray", header: "plain", radius: 8 }),
  preset("Ledger", {
    accent: "#17794a",
    tone: "gray",
    lines: "strong",
    density: "compact",
    radius: 0,
  }),
  preset("Paper", { accent: "#a8481c", tone: "warm", cells: "tinted" }),
  preset("Harbor", { accent: "#0f5f7a", header: "solid", radius: 8 }),
  preset("Fern", {
    accent: "#0f766e",
    tone: "green",
    cells: "tinted",
    header: "tint",
    density: "roomy",
    radius: 8,
  }),
  preset("Plum", { accent: "#7a3aa8", tone: "violet", header: "tint", lines: "light", radius: 12 }),
  preset("Terminal", {
    accent: "#3d6b1f",
    tone: "gray",
    header: "solid",
    lines: "light",
    density: "compact",
    radius: 0,
    font: "mono",
  }),
  // Text at 7:1 or better, and lines that do not fade into the cells.
  preset("High contrast", {
    accent: "#0033a0",
    tone: "gray",
    header: "plain",
    custom: {
      light: {
        bg: "#ffffff",
        text: "#000000",
        muted: "#262626",
        border: "#595959",
        "header-bg": "#ffffff",
        "header-text": "#000000",
        "row-hover-bg": "#ebebeb",
        "active-ring": "#0033a0",
        "control-bg": "#ffffff",
        "control-border": "#000000",
        error: "#8b0000",
        "changed-marker": "#6b4100",
      },
      dark: {
        bg: "#000000",
        text: "#ffffff",
        muted: "#e0e0e0",
        border: "#8c8c8c",
        "header-bg": "#000000",
        "header-text": "#ffffff",
        "row-hover-bg": "#262626",
        "active-ring": "#ffd60a",
        "control-bg": "#000000",
        "control-border": "#ffffff",
        error: "#ff9d97",
        "changed-marker": "#ffc14d",
      },
    },
  }),
];

export const accents = [
  "#2c57cd",
  "#0f5f7a",
  "#0f766e",
  "#17794a",
  "#a8481c",
  "#b0307a",
  "#7a3aa8",
  "#1f1f1f",
];

const pick = <Value>(values: readonly Value[], random: () => number) =>
  values[Math.floor(random() * values.length)] as Value;

/** Another look with the same row height, lines and font. */
export function shuffled(theme: ThemeConfig, random: () => number = Math.random): ThemeConfig {
  return {
    ...theme,
    accent: pick(accents, random),
    tone: pick(toneNames, random),
    cells: pick(cellFills, random),
    header: pick(headers, random),
    radius: pick(radii, random),
    custom: { light: {}, dark: {} },
  };
}

/* ---- Palette ---- */

/** The colors that are greys, so the tone applies to them. */
const greys: ColorName[] = [
  "bg",
  "text",
  "muted",
  "border",
  "header-bg",
  "header-text",
  "row-hover-bg",
  "control-bg",
  "control-border",
];

/** How much of the top color the mixed tokens hold, in percent, as in styles.css. */
const tints = {
  light: { selection: 20, active: 6, fill: 11, invalid: 8, match: 38 },
  dark: { selection: 28, active: 8, fill: 16, invalid: 14, match: 30 },
};

export interface Palette extends Colors {
  /** The background of a selected cell, which the CSS mixes in the browser. */
  selection: string;
  /** The accent for icons in the header; differs from the accent when that is hard to see there. */
  headerAccent: string;
}

/** The contrast each part needs in WCAG AA: 4.5 for text, 3 for lines and icons. */
const TEXT = 4.5;
const GRAPHIC = 3;

export function paletteOf(theme: ThemeConfig, mode: Mode): Palette {
  const light = mode === "light";
  const { hue, strength } = tones[theme.tone];
  const custom = theme.custom[mode];
  const colors: Colors = { ...shippedColors[mode] };

  if (theme.tone !== defaultTheme.tone) {
    for (const name of greys) {
      const { lightness, chroma } = toLch(colors[name]);
      colors[name] = lch(lightness, chroma * strength, hue);
    }
  }
  if (theme.cells === "tinted") {
    const tinted = (lightness: number, chroma: number) => lch(lightness, chroma * strength, hue);
    colors.bg = light ? tinted(0.984, 0.008) : tinted(0.235, 0.014);
    colors["row-hover-bg"] = light ? tinted(0.955, 0.013) : tinted(0.28, 0.016);
    colors["header-bg"] = light ? tinted(0.93, 0.016) : tinted(0.31, 0.018);
    if (!light) {
      colors["control-bg"] = tinted(0.265, 0.014);
      colors.border = tinted(0.375, 0.016);
    }
  }
  if (theme.lines !== "normal") {
    const { lightness, chroma, hue: own } = toLch(colors.border);
    const away = theme.lines === "strong" ? 0.09 : -0.045;
    colors.border = lch(light ? lightness - away : lightness + away, chroma, own);
  }
  colors.bg = custom.bg ?? colors.bg;

  if (theme.accent !== defaultTheme.accent) {
    const { lightness, chroma, hue: own } = toLch(theme.accent);
    colors["active-ring"] = light
      ? theme.accent
      : // A black accent becomes nearly white; any other keeps its hue.
        lch(chroma < 0.03 ? 0.88 : Math.max(lightness, 0.71), Math.min(chroma, 0.14), own);
  }
  colors["active-ring"] =
    custom["active-ring"] ??
    readable(colors["active-ring"], colors.bg, TEXT, light ? "darker" : "lighter");

  const accent = toLch(colors["active-ring"]);
  if (theme.header === "plain") colors["header-bg"] = colors.bg;
  if (theme.header === "tint") {
    colors["header-bg"] = mix(colors["active-ring"], light ? 14 : 20, colors.bg);
  }
  if (theme.header === "solid") {
    colors["header-bg"] = light
      ? lch(0.32, Math.min(accent.chroma, 0.095), accent.hue)
      : lch(0.4, Math.min(accent.chroma, 0.08), accent.hue);
    colors["header-text"] = "#ffffff";
  }
  Object.assign(colors, custom);

  return {
    ...colors,
    selection: mix(colors["active-ring"], tints[mode].selection, colors.bg),
    headerAccent: readable(
      colors["active-ring"],
      colors["header-bg"],
      TEXT,
      luminance(colors["header-bg"]) > 0.18 ? "darker" : "lighter",
    ),
  };
}

export interface ContrastCheck {
  mode: Mode;
  label: string;
  color: string;
  background: string;
  ratio: number;
  needed: number;
}

/** The pairs a reader depends on, in both modes. */
export function contrastChecks(theme: ThemeConfig): ContrastCheck[] {
  return modes.flatMap((mode) => {
    const colors = paletteOf(theme, mode);
    const pairs: Array<[string, string, string, number]> = [
      ["Text on cells", colors.text, colors.bg, TEXT],
      ["Text on selected cells", colors.text, colors.selection, TEXT],
      ["Header text", colors["header-text"], colors["header-bg"], TEXT],
      ["Secondary text", colors.muted, colors.bg, TEXT],
      ["Error text", colors.error, colors["control-bg"], TEXT],
      ["Active cell outline", colors["active-ring"], colors.bg, GRAPHIC],
      ["Header icons", colors.headerAccent, colors["header-bg"], GRAPHIC],
    ];
    return pairs.map(([label, color, background, needed]) => {
      return { mode, label, color, background, needed, ratio: contrast(color, background) };
    });
  });
}

/* ---- CSS ---- */

const spacing = {
  compact: { x: "0.5rem", y: "0.125rem", rowHeight: 25 },
  normal: { x: "0.625rem", y: "0.375rem", rowHeight: 35 },
  roomy: { x: "0.875rem", y: "0.625rem", rowHeight: 41 },
};

/** The `rowHeight` prop that fits the rows of a density. */
export const rowHeightOf = (theme: ThemeConfig) => spacing[theme.density].rowHeight;

const fontFamilies = {
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  app: "inherit",
  mono: "ui-monospace, Menlo, Consolas, monospace",
};

/**
 * Every color, also the ones left as shipped: a sheet that set only some would mix with Gridly's
 * dark palette on a dark system. The mixed tokens are repeated because a custom property resolves
 * its var() where it is declared.
 */
function colorLines(theme: ThemeConfig, mode: Mode): string[] {
  const colors = paletteOf(theme, mode);
  const tint = tints[mode];
  const over = (top: string, percent: number) =>
    `color-mix(in oklab, ${top} ${percent}%, var(--gridly-color-bg))`;
  const accent = "var(--gridly-color-active-ring)";
  return [
    `color-scheme: ${mode};`,
    ...colorNames.map((name) => `--gridly-color-${name}: ${colors[name]};`),
    `--gridly-color-selection-bg: ${over(accent, tint.selection)};`,
    `--gridly-color-active-bg: ${over(accent, tint.active)};`,
    `--gridly-color-fill-target-bg: ${over(accent, tint.fill)};`,
    `--gridly-color-invalid-bg: ${over("var(--gridly-color-error)", tint.invalid)};`,
    // Found text, from Gridly 0.3.0.
    `--gridly-color-match-bg: ${over("#ffc400", tint.match)};`,
    `--gridly-color-fill-target-border: ${accent};`,
    `--gridly-color-fill-handle: ${accent};`,
    `--gridly-focus-ring-color: ${accent};`,
    `--gridly-color-pin-shadow: rgb(0 0 0 / ${mode === "light" ? 18 : 45}%);`,
  ];
}

function shapeLines(theme: ThemeConfig): string[] {
  const { x, y } = spacing[theme.density];
  return [
    ...(theme.density === defaultTheme.density
      ? []
      : [`--gridly-spacing-cell-x: ${x};`, `--gridly-spacing-cell-y: ${y};`]),
    ...(theme.radius === defaultTheme.radius ? [] : [`--gridly-border-radius: ${theme.radius}px;`]),
    ...(theme.font === defaultTheme.font
      ? []
      : [`--gridly-font-family: ${fontFamilies[theme.font]};`]),
  ];
}

const rule = (selector: string, lines: string[]) =>
  `${selector} {\n${lines.map((line) => `  ${line}`).join("\n")}\n}`;

const headerParts = [
  ".gridly-header-state",
  ".gridly-header-pin",
  ".gridly-header-sort",
  ".gridly-column-menu-button",
  ".gridly-header-required",
];

/** Icons, focus and the `*` in the header use colors that can be too faint there. */
function headerRule(theme: ThemeConfig, mode: Mode, selector: string): string[] {
  const needed = (which: Mode) => {
    const colors = paletteOf(theme, which);
    return colors.headerAccent !== colors["active-ring"];
  };
  // The light rule reaches into dark mode too, so the dark one has to answer it.
  if (!needed(mode) && !(mode === "dark" && needed("light"))) return [];
  const { headerAccent } = paletteOf(theme, mode);
  return [
    rule(`${selector} :is(${headerParts.join(", ")})`, [
      `--gridly-color-active-ring: ${headerAccent};`,
      `--gridly-focus-ring-color: ${headerAccent};`,
      `--gridly-color-error: ${headerAccent};`,
    ]),
  ];
}

/**
 * The fields of the column menu and of Find are only a faint tint. A theme with strong control
 * borders draws that border around them too.
 */
function fieldRule(theme: ThemeConfig, mode: Mode, selector: string): string[] {
  const colors = paletteOf(theme, mode);
  if (contrast(colors["control-border"], colors["control-bg"]) < 7) return [];
  return [
    rule(`${selector} .gridly-column-menu-field`, [
      "box-shadow: inset 0 0 0 1px var(--gridly-color-control-border);",
    ]),
  ];
}

function modeRules(theme: ThemeConfig, mode: Mode, selector: string, shape: boolean): string {
  const lines = [...colorLines(theme, mode), ...(shape ? shapeLines(theme) : [])];
  return [
    rule(selector, lines),
    ...headerRule(theme, mode, selector),
    ...fieldRule(theme, mode, selector),
  ].join("\n\n");
}

/** The rules of one mode for a grid of the preview. */
export const previewCss = (theme: ThemeConfig, mode: Mode, selector: string) =>
  modeRules(theme, mode, selector, true);

export const scopes = ["one", "all"] as const;
export const darkModes = ["class", "system", "none"] as const;
export interface CssTarget {
  /** One grid by its class name, or every grid of the app. */
  scope: (typeof scopes)[number];
  /** What turns the dark palette on. */
  dark: (typeof darkModes)[number];
}

/** The stylesheet people copy. */
export function themeCss(theme: ThemeConfig, { scope, dark }: CssTarget): string {
  const selector = scope === "all" ? ":root" : ".my-grid";
  const light = modeRules(theme, "light", selector, true);
  if (dark === "none") return light;
  if (dark === "class") {
    const darkSelector = scope === "all" ? ".dark" : ".dark .my-grid";
    return `${light}\n\n${modeRules(theme, "dark", darkSelector, false)}`;
  }
  const rules = modeRules(theme, "dark", selector, false).replace(/^(?=.)/gm, "  ");
  return `${light}\n\n@media (prefers-color-scheme: dark) {\n${rules}\n}`;
}

/* ---- Address ---- */

const choices = {
  tone: toneNames,
  cells: cellFills,
  header: headers,
  lines: lineWeights,
  density: densities,
  radius: radii,
  font: fonts,
} satisfies Partial<Record<keyof ThemeConfig, readonly unknown[]>>;
type ChoiceName = keyof typeof choices;
const choiceNames = Object.keys(choices) as ChoiceName[];

const readColor = (raw: string | null) =>
  raw !== null && /^[0-9a-f]{6}$/i.test(raw) ? `#${raw.toLowerCase()}` : undefined;

/** Reads a shared address. Anything it does not know keeps its default. */
export function readTheme(search: string): ThemeConfig {
  const params = new URLSearchParams(search);
  const chosen: Record<string, unknown> = {};
  for (const name of choiceNames) {
    const value = (choices[name] as readonly unknown[]).find(
      (option) => String(option) === params.get(name),
    );
    if (value !== undefined) chosen[name] = value;
  }
  const custom: ThemeConfig["custom"] = { light: {}, dark: {} };
  for (const mode of modes) {
    for (const name of colorNames) {
      const color = readColor(params.get(`${mode}-${name}`));
      if (color !== undefined) custom[mode][name] = color;
    }
  }
  return {
    ...defaultTheme,
    ...chosen,
    accent: readColor(params.get("accent")) ?? defaultTheme.accent,
    custom,
  };
}

/** Writes only what differs from the defaults, so a plain link stays plain. */
export function writeTheme(theme: ThemeConfig): string {
  const params = new URLSearchParams();
  if (theme.accent !== defaultTheme.accent) params.set("accent", theme.accent.slice(1));
  for (const name of choiceNames) {
    if (theme[name] !== defaultTheme[name]) params.set(name, String(theme[name]));
  }
  for (const mode of modes) {
    for (const [name, color] of Object.entries(theme.custom[mode])) {
      params.set(`${mode}-${name}`, color.slice(1));
    }
  }
  const query = params.toString();
  return query === "" ? "" : `?${query}`;
}

/** Two themes are the same when they have the same address. */
export const sameTheme = (a: ThemeConfig, b: ThemeConfig) => writeTheme(a) === writeTheme(b);
