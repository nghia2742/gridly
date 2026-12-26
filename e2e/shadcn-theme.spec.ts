import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// `@niano/gridly-themes/shadcn.css` in a page with shadcn/ui's default neutral tokens.
// The playground grid is used, with its own theme class taken off.

const theme = readFileSync(resolve("packages/themes/src/shadcn.css"), "utf8");
const tokens = `
:root {
  --radius: 0.625rem; --background: oklch(1 0 0); --foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0); --primary: oklch(0.205 0 0); --primary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.97 0 0); --muted-foreground: oklch(0.556 0 0);
  --destructive: oklch(0.577 0.245 27.325); --border: oklch(0.922 0 0); --input: oklch(0.922 0 0);
}
.dark {
  --background: oklch(0.145 0 0); --foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0); --primary: oklch(0.922 0 0); --primary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.269 0 0); --muted-foreground: oklch(0.708 0 0);
  --destructive: oklch(0.704 0.191 22.216); --border: oklch(1 0 0 / 10%); --input: oklch(1 0 0 / 15%);
}`;

async function open(page: Page, mode: "light" | "dark", position: "first" | "last" = "last") {
  await page.goto("/playground");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
  // The site's demo theme would win over the one under test.
  await page.evaluate(() =>
    document.querySelectorAll(".demo-grid").forEach((grid) => grid.classList.remove("demo-grid")),
  );
  await page.evaluate(
    ([css, themeCss, dark, first]) => {
      document.documentElement.classList.remove("light", "dark");
      if (dark) document.documentElement.classList.add("dark");
      const add = (text: string, before: boolean) => {
        const style = document.createElement("style");
        style.textContent = text;
        if (before) document.head.prepend(style);
        else document.head.append(style);
      };
      add(css, false);
      add(themeCss, first);
    },
    [tokens, theme, mode === "dark", position === "first"] as const,
  );
}

/** Values of `--gridly-color-*` tokens on an element, as sRGB bytes. */
const colors = (page: Page, names: string[], selector = ".gridly-grid") =>
  page.locator(selector).evaluate((element, wanted) => {
    const context = document.createElement("canvas").getContext("2d", {
      willReadFrequently: true,
    }) as CanvasRenderingContext2D;
    const probe = element.appendChild(document.createElement("span"));
    const read = wanted.map((name) => {
      probe.style.backgroundColor = `var(--gridly-color-${name})`;
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(probe).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    });
    probe.remove();
    return Object.fromEntries(wanted.map((name, index) => [name, read[index] as number[]]));
  }, names);

const luminance = (color: number[]) => {
  const [r, g, b] = color.map((byte) => {
    const value = byte / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

for (const mode of ["light", "dark"] as const) {
  // The system prefers the other mode: the class of the app decides.
  test(`the grid takes the app's ${mode} colors and stays readable`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode === "light" ? "dark" : "light" });
    await open(page, mode);
    const backgrounds = [
      "bg",
      "header-bg",
      "row-hover-bg",
      "selection-bg",
      "active-bg",
      "fill-target-bg",
      "control-bg",
      "invalid-bg",
    ];
    const color = await colors(page, [...backgrounds, "text", "muted", "active-ring", "error"]);
    const get = (name: string) => color[name] as number[];

    expect(get("bg")).toEqual(mode === "light" ? [255, 255, 255, 255] : [10, 10, 10, 255]);
    for (const name of backgrounds) {
      // Opaque, or pinned cells would show what scrolls below them.
      expect(get(name)[3], name).toBe(255);
      expect(contrast(get("text"), get(name)), `text on ${name}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(get("muted"), get("bg")), "muted").toBeGreaterThanOrEqual(4.5);
    expect(contrast(get("active-ring"), get("bg")), "ring").toBeGreaterThanOrEqual(3);
    expect(contrast(get("error"), get("control-bg")), "error").toBeGreaterThanOrEqual(4.5);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(
      mode,
    );
  });
}

test("it wins over the default palette in any import order, and an app rule wins over it", async ({
  page,
}) => {
  await open(page, "dark", "first");
  expect((await colors(page, ["bg"])).bg).toEqual([10, 10, 10, 255]);
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = ":root { --gridly-color-bg: rgb(1 2 3); }";
    document.head.prepend(style);
  });
  expect((await colors(page, ["bg"])).bg).toEqual([1, 2, 3, 255]);
});

test("a .dark wrapper in a light page gets the dark colors", async ({ page }) => {
  await open(page, "light");
  await page.locator(".gridly-grid").evaluate((grid) => grid.parentElement?.classList.add("dark"));
  expect((await colors(page, ["bg"])).bg).toEqual([10, 10, 10, 255]);
});

test("text on the primary color uses its paired foreground", async ({ page }) => {
  await open(page, "dark");
  // The playground has buttons of its own, so this adds one with the Save class. It goes on
  // the body, because React can drop a node it does not know from inside the page.
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.className = "gridly-form-button gridly-form-button-primary";
    button.textContent = "Save changes";
    document.body.append(button);
  });
  const save = page.locator(".gridly-form-button-primary");
  await expect(save).toHaveCSS("color", "oklch(0.205 0 0)");
  await expect(save).toHaveCSS("background-color", "oklch(0.922 0 0)");
});
