import { expect, test, type Page } from "@playwright/test";
import { COL, cell, editCell, openPlayground } from "./helpers";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });
test.beforeEach(async ({ page }) => openPlayground(page));

const bar = (page: Page) => page.getByRole("toolbar");
const button = (page: Page, name: string) => bar(page).getByRole("button", { name, exact: true });

/** Nothing of the bar is cut off. */
const fits = (page: Page) =>
  bar(page).evaluate((element) => element.scrollWidth <= element.clientWidth);

for (const width of [1280, 820, 600, 375]) {
  test(`the toolbar fits a ${width}px window, with every action in reach`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await editCell(page, 0, COL.role, "First");
    await expect(button(page, "Undo")).toBeVisible();
    await expect(button(page, "Redo")).toBeVisible();
    await expect(button(page, "Save")).toBeVisible();
    await expect.poll(() => fits(page)).toBe(true);

    // What the bar has no room for is in its menu.
    const more = button(page, "More");
    for (const name of ["Add row", "Find", "Columns", "Export CSV", "Reset table"]) {
      if (await button(page, name).isVisible()) continue;
      await more.click();
      await expect(page.getByRole("menuitem", { name })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(more).toBeFocused();
    }
    if (width === 1280) await expect(more).toHaveCount(0);
    if (width === 375) await expect(more).toBeVisible();
  });
}

test("labels and buttons come back when the window grows again", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(button(page, "More")).toBeVisible();
  // Wide enough for every label with the settings beside the table.
  await page.setViewportSize({ width: 1440, height: 800 });
  await expect(button(page, "More")).toHaveCount(0);
  await expect(button(page, "Reset table")).toHaveText("Reset table");
});

test("ticked rows have the bar to themselves", async ({ page }) => {
  await page.goto("/playground?rows=100");
  await page
    .getByRole("checkbox", { name: /^Select row / })
    .first()
    .check();
  await expect(bar(page).getByRole("status").first()).toHaveText("1 row selected");
  await expect(button(page, "Save")).toHaveCount(0);

  await button(page, "Duplicate").click();
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "102");
  await expect(button(page, "Save")).toBeVisible();

  await page
    .getByRole("checkbox", { name: /^Select row / })
    .first()
    .check();
  await button(page, "Delete").click();
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "101");
});

test("the right-click menu copies and pastes a cell", async ({ page }) => {
  const menu = page.getByRole("menu", { name: "Row actions" });
  await cell(page, 0, COL.role).click({ button: "right" });
  await menu.getByRole("menuitem", { name: "Copy", exact: true }).click();
  await expect(menu).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("Designer");

  await cell(page, 1, COL.role).click({ button: "right" });
  await menu.getByRole("menuitem", { name: "Paste" }).click();
  await expect(cell(page, 1, COL.role)).toHaveText("Designer");
  await expect(cell(page, 1, COL.role)).toBeFocused();
});

test("after an edit, copy takes the cell Enter moved to, or the edited one above it", async ({ page }) => {
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  // The clipboard holds another name before.
  await page.getByRole("gridcell", { name: "Priya Shah", exact: true }).first().click();
  await page.keyboard.press("ControlOrMeta+c");
  await expect.poll(clipboard).toBe("Priya Shah");

  await editCell(page, 0, COL.name, "New name");
  await expect(cell(page, 1, COL.name)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+c");
  await expect.poll(clipboard).not.toBe("Priya Shah");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ControlOrMeta+c");
  await expect.poll(clipboard).toBe("New name");

  await cell(page, 1, COL.name).click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(cell(page, 1, COL.name)).toHaveText("New name");
});
