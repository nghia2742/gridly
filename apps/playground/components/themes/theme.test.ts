import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast, lch, mix, toLch } from "./color";
import {
  cellFills,
  colorNames,
  contrastChecks,
  defaultTheme,
  headers,
  lineWeights,
  modes,
  paletteOf,
  presets,
  readTheme,
  shippedColors,
  shuffled,
  themeCss,
  toneNames,
  writeTheme,
  type ThemeConfig,
} from "./theme";

const styles = readFileSync(join(process.cwd(), "packages/themes/src/styles.css"), "utf8");
const failures = (theme: ThemeConfig) =>
  contrastChecks(theme).filter((check) => check.ratio < check.needed);

describe("color math", () => {
  it("keeps a color through OKLCH and back", () => {
    for (const color of ["#000000", "#ffffff", "#2c57cd", "#a8481c", "#12161b"]) {
      const { lightness, chroma, hue } = toLch(color);
      expect(lch(lightness, chroma, hue)).toBe(color);
    }
  });

  it("gives the WCAG ratios and the ends of a mix", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(mix("#2c57cd", 100, "#ffffff")).toBe("#2c57cd");
    expect(mix("#2c57cd", 0, "#ffffff")).toBe("#ffffff");
  });
});

describe("palette", () => {
  it("starts from the colors that styles.css ships", () => {
    const blocks = {
      light: styles.slice(styles.indexOf(":where(:root) {")),
      dark: styles.slice(styles.indexOf(':where([data-gridly-theme="dark"], .dark) {')),
    };
    for (const mode of modes) {
      for (const name of colorNames) {
        const shipped = new RegExp(`--gridly-color-${name}: ([^;]+);`).exec(blocks[mode])?.[1];
        expect(shippedColors[mode][name], `${mode} ${name}`).toBe(shipped);
        expect(paletteOf(defaultTheme, mode)[name], `${mode} ${name}`).toBe(shipped);
      }
    }
  });

  it("is readable for every preset and every mix of choices, whatever the accent", () => {
    for (const preset of presets) expect(failures(preset.theme), preset.name).toEqual([]);
    const accents = ["#ffffff", "#000000", "#ffee00", "#00ff66", "#ff0000", "#0000ff", "#808080"];
    for (const accent of accents)
      for (const tone of toneNames)
        for (const cells of cellFills)
          for (const header of headers)
            for (const lines of lineWeights) {
              const theme = { ...defaultTheme, accent, tone, cells, header, lines };
              expect(failures(theme), writeTheme(theme)).toEqual([]);
            }
  });

  it("gives the High contrast preset text at 7 to 1 or better in both modes", () => {
    const theme = presets.find((preset) => preset.name === "High contrast")!.theme;
    for (const check of contrastChecks(theme)) {
      expect(check.ratio, `${check.mode}: ${check.label}`).toBeGreaterThanOrEqual(7);
    }
  });

  it("reports a color set by hand that cannot be read", () => {
    const theme = { ...defaultTheme, custom: { light: { text: "#eeeeee" }, dark: {} } };
    expect(failures(theme).map(({ mode, label }) => `${mode}: ${label}`)).toEqual([
      "light: Text on cells",
      "light: Text on selected cells",
    ]);
  });

  it("keeps rows, lines and font when it shuffles", () => {
    const theme: ThemeConfig = { ...defaultTheme, density: "compact", font: "mono" };
    const next = shuffled(theme, () => 0.99);
    expect(next).toMatchObject({ density: "compact", font: "mono", radius: 12, header: "solid" });
  });
});

describe("css", () => {
  const names = (css: string) => new Set(css.match(/--gridly-color-[a-z-]+(?=:)/g));

  it("sets every color token of styles.css in each mode", () => {
    const [light = "", dark = ""] = themeCss(defaultTheme, { scope: "one", dark: "class" }).split(
      "\n\n",
    );
    for (const token of names(styles)) {
      expect(names(light), token).toContain(token);
      expect(names(dark), token).toContain(token);
    }
  });

  it("puts the palettes where the target asks", () => {
    const selectors = (scope: "one" | "all", dark: "class" | "system" | "none") =>
      themeCss(defaultTheme, { scope, dark })
        .split("\n")
        .filter((line) => line.endsWith("{"))
        .map((line) => line.trim());
    expect(selectors("one", "class")).toEqual([".my-grid {", ".dark .my-grid {"]);
    expect(selectors("all", "class")).toEqual([":root {", ".dark {"]);
    expect(selectors("one", "none")).toEqual([".my-grid {"]);
    expect(selectors("all", "system")).toEqual([
      ":root {",
      "@media (prefers-color-scheme: dark) {",
      ":root {",
    ]);
  });

  it("writes spacing, corners and font only when they change", () => {
    const target = { scope: "one", dark: "class" } as const;
    expect(themeCss(defaultTheme, target)).not.toMatch(/spacing|radius|font-family/);
    const theme = { ...defaultTheme, density: "roomy", radius: 0, font: "app" } as const;
    const css = themeCss(theme, target);
    expect(css).toContain("--gridly-spacing-cell-y: 0.625rem;");
    expect(css).toContain("--gridly-border-radius: 0px;");
    expect(css).toContain("--gridly-font-family: inherit;");
  });

  it("outlines the menu and Find fields only in a theme with strong control borders", () => {
    const target = { scope: "one", dark: "class" } as const;
    expect(themeCss(defaultTheme, target)).not.toContain("gridly-column-menu-field");
    const css = themeCss(presets.find((preset) => preset.name === "High contrast")!.theme, target);
    expect(css).toContain("\n.my-grid .gridly-column-menu-field {");
    expect(css).toContain("\n.dark .my-grid .gridly-column-menu-field {");
  });

  it("recolors header icons on a solid header, and answers that rule in dark mode", () => {
    const target = { scope: "one", dark: "class" } as const;
    expect(themeCss(defaultTheme, target)).not.toContain("gridly-header-pin");
    const css = themeCss({ ...defaultTheme, header: "solid" }, target);
    expect(css).toContain("\n.my-grid :is(.gridly-header-state, .gridly-header-pin");
    expect(css).toContain("\n.dark .my-grid :is(.gridly-header-state, .gridly-header-pin");
  });
});

describe("address", () => {
  it("is empty for the default theme and keeps any other", () => {
    expect(writeTheme(defaultTheme)).toBe("");
    const theme: ThemeConfig = {
      ...defaultTheme,
      accent: "#0f766e",
      tone: "warm",
      radius: 0,
      custom: { light: { "header-bg": "#ffeedd" }, dark: { bg: "#000000" } },
    };
    expect(readTheme(writeTheme(theme))).toEqual(theme);
    for (const preset of presets) {
      expect(readTheme(writeTheme(preset.theme)), preset.name).toEqual(preset.theme);
    }
  });

  it("ignores what it does not know", () => {
    expect(
      readTheme("?accent=red;}&tone=neon&radius=99&light-bg=url(x)&dark-nothing=000000"),
    ).toEqual(defaultTheme);
  });
});
