import { expect, test, type Locator, type Page } from "@playwright/test";

/** The root of a preview grid, which has the theme's class. */
const grid = (page: Page, mode: "light" | "dark") => page.locator(`.theme-preview-${mode}`);
const style = (locator: Locator, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

test("the CSS of a preset gives another grid the look of the preview", async ({ page }) => {
  await page.goto("/themes");
  for (const mode of ["light", "dark"] as const) {
    await expect(grid(page, mode).locator("td.gridly-cell-selected")).toHaveCount(6);
  }
  // The grid clears a selection when its data changes; the example one has to outlast that.
  await page.waitForTimeout(500);
  await expect(page.locator("td.gridly-cell-selected")).toHaveCount(12);
  await page.getByRole("button", { name: "Fern", exact: true }).click();
  await expect(page).toHaveURL(/accent=0f766e/);

  const look = async (root: Locator) => ({
    header: await style(root.locator("thead"), "background-color"),
    cell: await style(root, "background-color"),
    radius: await style(root, "border-top-left-radius"),
    padding: await style(root.locator("tbody td[role='gridcell']").first(), "padding-top"),
  });
  const light = await look(grid(page, "light"));
  const dark = await look(grid(page, "dark"));
  expect(light.header).not.toBe(dark.header);
  const css = await page.getByRole("region", { name: "CSS" }).locator("pre").textContent();
  expect(css).toContain(".dark .my-grid {");

  // A consumer's page: the sheet after Gridly's, and the class on the grid.
  // A grid without the bar above it: the class then goes on the grid itself.
  await page.goto("/docs/columns");
  const other = page.locator(".gridly-grid").first();
  await expect(other.locator("tbody td[role='gridcell']").first()).toBeVisible();
  await other.evaluate((element) => {
    element.classList.remove("demo-grid");
    element.classList.add("my-grid");
  });
  await page.addStyleTag({ content: css ?? "" });
  await expect.poll(() => look(other)).toEqual(light);
  await page.evaluate(() => document.documentElement.classList.replace("light", "dark"));
  await expect.poll(() => look(other)).toEqual(dark);
});

test("a shared address opens its theme, and the preview is a working grid", async ({ page }) => {
  await page.goto("/themes?accent=7a3aa8&header=solid&density=compact");
  await expect(page.getByRole("radio", { name: "Solid" })).toBeChecked();
  await expect(page.getByText("All 14 contrast checks pass")).toBeVisible();
  const light = grid(page, "light");
  await light.getByRole("button", { name: "Name column options" }).click();
  await expect(page.getByText("Hide column")).toBeVisible();
  await page.keyboard.press("Escape");
  await light.getByRole("gridcell", { name: "Jon Bell" }).dblclick();
  await page.locator(".gridly-editor-input").fill("Jo Bell");
  await page.keyboard.press("Enter");
  await expect(light.getByRole("gridcell", { name: "Jo Bell" })).toBeVisible();
});

test("the builder is one step from the header, the Theming page and the playground", async ({
  page,
}) => {
  for (const [from, name] of [
    ["/", "Themes"],
    ["/docs/theming", "Theme builder"],
    ["/playground", "Make your own"],
  ] as const) {
    await page.goto(from);
    // The playground's link is in its settings, closed in a window of this height.
    if (from === "/playground") await page.getByText("Settings", { exact: true }).click();
    await page.getByRole("link", { name, exact: true }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Theme builder" })).toBeVisible();
  }
});
