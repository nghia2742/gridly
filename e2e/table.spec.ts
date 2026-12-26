import { expect, test } from "@playwright/test";
import { COL, cell, editCell, mod, openPlayground } from "./helpers";

test.beforeEach(async ({ page }) => openPlayground(page));

const sortButton = (page: import("@playwright/test").Page, name: string) =>
  page.locator(`th[data-column-id="${name}"] .gridly-header-sort`);

test("sorting reorders the rows and a second click reverses them", async ({ page }) => {
  const first = cell(page, 0, COL.name);
  await expect(first).toHaveText("Maya Chen");
  await sortButton(page, "name").click();
  await expect(first).not.toHaveText("Maya Chen");
  const ascending = await first.innerText();
  await sortButton(page, "name").click();
  await expect(first).not.toHaveText(ascending);
});

test("an edit made while sorted lands on the right row and undoes cleanly", async ({ page }) => {
  await sortButton(page, "name").click();
  const name = await cell(page, 0, COL.name).innerText();
  await editCell(page, 0, COL.role, "Sorted edit");
  await expect(cell(page, 0, COL.name)).toHaveText(name);
  await expect(cell(page, 0, COL.role)).toHaveText("Sorted edit");
  await page.keyboard.press(mod("z"));
  await expect(cell(page, 0, COL.role)).not.toHaveText("Sorted edit");
});

test("a column filter keeps only matching rows and clearing it brings them back", async ({
  page,
}) => {
  await page.getByRole("button", { name: /^Role column options/ }).click();
  const filter = page.getByLabel("Filter Role");
  await filter.fill("Designer");
  await expect(cell(page, 0, COL.role)).toHaveText("Designer");
  await expect(cell(page, 1, COL.role)).toHaveText("Designer");
  await filter.fill("");
  await expect(cell(page, 1, COL.role)).toHaveText("Engineer");
});

test("a CSS-string height sizes the grid to the viewport and still virtualizes and scrolls", async ({
  page,
}) => {
  await page.goto("/playground?height=60vh");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
  const grid = page.locator(".gridly-grid").first();
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  // The settings are read from the address after hydration.
  // The height is that of the frame, with the toolbar; the table scrolls inside it.
  await expect(page.locator(".gridly-frame").first()).toHaveCSS(
    "height",
    `${(viewport?.height ?? 0) * 0.6}px`,
  );
  const rendered = await page.locator("tbody tr[data-index]").count();
  expect(rendered).toBeGreaterThan(0);
  expect(rendered).toBeLessThan(100);
  await grid.evaluate((element) => {
    element.scrollTop = 5000;
  });
  await expect.poll(async () => grid.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect
    .poll(async () =>
      Number(await page.locator("tbody tr[data-index]").last().getAttribute("data-index")),
    )
    .toBeGreaterThan(50);
});
