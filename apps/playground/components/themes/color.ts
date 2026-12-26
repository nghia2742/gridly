/** The color math of the theme builder. Colors are `#rrggbb`; lightness and chroma are OKLCH. */

type Triple = [number, number, number];

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const fromLinear = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

const channel = (hex: string, start: number) =>
  toLinear(parseInt(hex.slice(start, start + 2), 16) / 255);
const linearRgb = (hex: string): Triple => [channel(hex, 1), channel(hex, 3), channel(hex, 5)];

function toLab(hex: string): Triple {
  const [r, g, b] = linearRgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function labToLinearRgb([lightness, a, b]: Triple): Triple {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const toHex = (rgb: Triple) =>
  `#${rgb
    .map((value) =>
      Math.round(255 * fromLinear(Math.min(1, Math.max(0, value))))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

export function toLch(hex: string) {
  const [lightness, a, b] = toLab(hex);
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { lightness, chroma: Math.hypot(a, b), hue };
}

/** Lowers the chroma until the color exists in sRGB. */
export function lch(lightness: number, chroma: number, hue: number): string {
  const angle = (hue * Math.PI) / 180;
  for (let next = chroma; next > 0; next -= 0.004) {
    const rgb = labToLinearRgb([lightness, next * Math.cos(angle), next * Math.sin(angle)]);
    if (rgb.every((value) => value >= -0.0005 && value <= 1.0005)) return toHex(rgb);
  }
  return toHex(labToLinearRgb([lightness, 0, 0]));
}

/** What `color-mix(in oklab, top percent%, base)` gives. */
export function mix(top: string, percent: number, base: string): string {
  const over = toLab(top);
  const under = toLab(base);
  const at = (index: 0 | 1 | 2) => (over[index] * percent + under[index] * (100 - percent)) / 100;
  return toHex(labToLinearRgb([at(0), at(1), at(2)]));
}

export function luminance(hex: string): number {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast ratio, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [first, second] = [luminance(a), luminance(b)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/** Moves the lightness of `color`, keeping its hue, until it reaches `ratio` on `background`. */
export function readable(
  color: string,
  background: string,
  ratio: number,
  direction: "darker" | "lighter",
): string {
  const { lightness, chroma, hue } = toLch(color);
  const step = direction === "darker" ? -0.01 : 0.01;
  let result = color;
  // White can come back from the math a hair above 1.
  let next = Math.min(1, lightness);
  while (contrast(result, background) < ratio && next + step >= 0 && next + step <= 1) {
    next += step;
    result = lch(next, chroma, hue);
  }
  return result;
}
