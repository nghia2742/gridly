import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

// GRID-039: contrast and hue checks on the default tokens in styles.css.

type Rgb = [number, number, number]; // sRGB, 0..1

const styles = readFileSync(join(process.cwd(), "packages", "themes", "src", "styles.css"), "utf8");
function blockAfter(selector: string): string {
  const start = styles.indexOf(selector);
  if (start < 0) throw new Error(`Missing ${selector}`);
  const open = styles.indexOf("{", start);
  return styles.slice(open + 1, styles.indexOf("\n}", open));
}

function declarations(block: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const match of block
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .matchAll(/(--gridly-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const value = (match[2] as string)
      .replace(/\s+/g, " ")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")")
      .trim();
    map.set(match[1] as string, value);
  }
  return map;
}

const lightBlock = blockAfter(":where(:root) {");
const darkBlock = blockAfter(':where([data-gridly-theme="dark"], .dark) {');
const mediaBlock = styles.slice(
  styles.indexOf("@media (prefers-color-scheme: dark)"),
  styles.indexOf(':where([data-gridly-theme="dark"], .dark) {'),
);
const lightWrapperBlock = blockAfter(':where([data-gridly-theme="light"], .light):not(:root) {');
const themes = { light: declarations(lightBlock), dark: declarations(darkBlock) };

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function toOklab(rgb: Rgb): Rgb {
  const [r, g, b] = rgb.map(toLinear) as Rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => toGamma(Math.min(1, Math.max(0, v)))) as Rgb;
}

/** Resolves hex, var() and `color-mix(in oklab, A p%, B)` against one theme. */
function resolve(declared: Map<string, string>, value: string): Rgb {
  const v = value.trim();
  const ref = v.match(/^var\((--gridly-[a-z0-9-]+)\)$/);
  if (ref) return resolve(declared, declared.get(ref[1] as string) ?? `missing ${ref[1]}`);
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1] as string, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255) as Rgb;
  }
  const mix = v.match(/^color-mix\(in oklab, (.+) (\d+)%, (.+)\)$/);
  if (mix) {
    const p = Number(mix[2]) / 100;
    const a = toOklab(resolve(declared, mix[1] as string));
    const b = toOklab(resolve(declared, mix[3] as string));
    return fromOklab(a.map((x, i) => x * p + (b[i] as number) * (1 - p)) as Rgb);
  }
  throw new Error(`Cannot resolve "${value}"`);
}

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map(toLinear) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
const hue = (rgb: Rgb) => {
  const [, a, b] = toOklab(rgb);
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
};
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const lightness = (rgb: Rgb) => toOklab(rgb)[0];

describe("default theme palette", () => {
  it("uses no Tailwind palette value", () => {
    const tailwind = [
      "#1f2937",
      "#6b7280",
      "#d1d5db",
      "#f3f4f6",
      "#f9fafb",
      "#111827",
      "#dbeafe",
      "#eff6ff",
      "#2563eb",
      "#f0f9ff",
      "#b91c1c",
      "#d97706",
      "#fef2f2",
    ];
    const defaults = (lightBlock + darkBlock).toLowerCase();
    for (const value of tailwind) expect(defaults, value).not.toContain(value);
    expect(defaults).not.toContain("rgb(15 23 42");
  });

  it("declares the same tokens in the light and dark palettes", () => {
    expect([...themes.dark.keys()].filter((k) => k.startsWith("--gridly-color-")).sort()).toEqual(
      [...themes.light.keys()].filter((k) => k.startsWith("--gridly-color-")).sort(),
    );
  });

  it("repeats the light palette for a light wrapper inside a dark page", () => {
    const wrapper = declarations(lightWrapperBlock);
    for (const [name, value] of themes.light) {
      if (name.startsWith("--gridly-color-") || name === "--gridly-focus-ring-color") {
        expect(wrapper.get(name), name).toBe(value);
      }
    }
  });

  it("applies the dark palette from the system unless the root is forced light", () => {
    expect(mediaBlock).toContain(':where(:root:not([data-gridly-theme="light"], .light))');
    expect(declarations(mediaBlock)).toEqual(themes.dark);
  });

  describe.each(Object.entries(themes))("%s", (_name, declared) => {
    const token = (name: string) => resolve(declared, `var(--gridly-color-${name})`);

    it("keeps body text at 4.5:1 on every background it sits on", () => {
      const text = token("text");
      for (const bg of [
        "bg",
        "row-hover-bg",
        "selection-bg",
        "active-bg",
        "fill-target-bg",
        "header-bg",
      ]) {
        expect(contrast(text, token(bg)), `text on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(token("header-text"), token("header-bg")), "header").toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrast(token("muted"), token("bg")), "muted on bg").toBeGreaterThanOrEqual(4.5);
    });

    it("keeps rings and the error at 3:1 on their backgrounds", () => {
      const backgrounds = [
        "bg",
        "row-hover-bg",
        "selection-bg",
        "active-bg",
        "fill-target-bg",
        "control-bg",
      ];
      for (const bg of backgrounds) {
        expect(
          contrast(token("active-ring"), token(bg)),
          `active-ring on ${bg}`,
        ).toBeGreaterThanOrEqual(3);
        expect(contrast(token("error"), token(bg)), `error on ${bg}`).toBeGreaterThanOrEqual(3);
      }
      expect(
        contrast(resolve(declared, "var(--gridly-focus-ring-color)"), token("bg")),
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrast(token("error"), token("invalid-bg")),
        "error on invalid-bg",
      ).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token("changed-marker"), token("bg")), "marker on bg").toBeGreaterThanOrEqual(
        3,
      );
    });

    it("separates hover, selection, active cell and fill target by background alone", () => {
      const bg = lightness(token("bg"));
      const away = (name: string) => Math.abs(lightness(token(name)) - bg);
      for (const name of ["row-hover-bg", "active-bg", "fill-target-bg", "selection-bg"]) {
        expect(contrast(token(name), token("bg")), name).toBeGreaterThanOrEqual(1.05);
      }
      // Hover stays quieter than the selection; the accent states grow in clear steps.
      expect(away("row-hover-bg")).toBeLessThan(away("selection-bg"));
      expect(away("fill-target-bg") - away("active-bg")).toBeGreaterThan(0.015);
      expect(away("selection-bg") - away("fill-target-bg")).toBeGreaterThan(0.03);
      // Hover is neutral; the selection carries the accent.
      const chroma = (name: string) => Math.hypot(toOklab(token(name))[1], toOklab(token(name))[2]);
      expect(chroma("row-hover-bg")).toBeLessThan(chroma("selection-bg"));
    });

    it("keeps all neutrals in one hue and all accent colors in another", () => {
      const neutrals = [
        "text",
        "muted",
        "border",
        "header-bg",
        "header-text",
        "row-hover-bg",
        "control-border",
      ];
      const base = hue(token("border"));
      for (const name of neutrals) expect(hueGap(hue(token(name)), base), name).toBeLessThan(10);
      const accent = hue(token("active-ring"));
      for (const name of ["selection-bg", "active-bg", "fill-target-bg"]) {
        expect(hueGap(hue(token(name)), accent), name).toBeLessThan(10);
      }
      expect(hueGap(accent, base)).toBeGreaterThan(5);
    });
  });

  it("draws vertical cell borders lighter than horizontal ones", () => {
    const cell = styles.match(/\.gridly-cell\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(cell).toMatch(/border-right:[^;]*color-mix\(in oklab, var\(--gridly-color-border\)/);
    expect(cell).toMatch(/border-bottom:[^;]*var\(--gridly-color-border\);/);
    expect(cell).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });
});
