import { expect, test, type Page } from "@playwright/test";
import { activeCell, cell, COL, mod } from "./helpers";

// A key or a command that goes to a cell leaves it in view, between the header and the bottom.
test.describe.configure({ timeout: 120_000 });

async function open(page: Page, rows: number) {
  await page.goto(`/playground?rows=${rows}&inspector=0`);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", String(rows + 1), {
    timeout: 60_000,
  });
  await expect(cell(page, 0, COL.name)).toBeVisible();
}

/** Whether an element of the grid is whole in the view, below the header. */
const inView = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const grid = document.querySelector<HTMLElement>(".gridly-grid")!;
    const element = grid.querySelector(selector);
    if (element === null) return false;
    const box = element.getBoundingClientRect();
    const view = grid.getBoundingClientRect();
    const header = grid.querySelector(".gridly-header")!.getBoundingClientRect();
    return box.top >= header.bottom - 1 && box.bottom <= view.top + grid.clientHeight + 1;
  }, selector);

test("reaches the cell where rows are higher than estimated", async ({ page }) => {
  await open(page, 10_000);
  await page.addStyleTag({
    content: 'tr[data-index$="3"] td, tr[data-index$="7"] td { height: 140px }',
  });
  await cell(page, 0, COL.name).click();
  for (const key of ["End", "Home", "ArrowDown"]) {
    await page.keyboard.press(mod(key));
    // Once the rows around it are measured.
    await page.waitForTimeout(500);
    expect(await inView(page, "td.gridly-cell-active"), key).toBe(true);
  }
});

test("typing brings a scrolled-away editor out from under the header", async ({ page }) => {
  await open(page, 100_000);
  const grid = page.locator(".gridly-grid");
  await grid.evaluate((e) => (e.scrollTop = e.scrollHeight / 2));
  const row = page.locator("tbody tr[data-index]").nth(12);
  await expect.poll(async () => Number(await row.getAttribute("data-index"))).toBeGreaterThan(1000);
  await row.locator("td.gridly-cell").first().click();
  await page.keyboard.press("F2");
  await grid.evaluate((e) => (e.scrollTop += 20_000));
  await page.waitForTimeout(200);
  await page.keyboard.type("a");
  await expect.poll(() => inView(page, ".gridly-editor-input")).toBe(true);
});

test("undo and redo follow a row to its sorted place", async ({ page }) => {
  await open(page, 100_000);
  await page
    .getByRole("columnheader", { name: /Salary/ })
    .getByRole("button")
    .first()
    .click();
  await expect(page.getByRole("columnheader", { name: /Salary/ })).toHaveAttribute(
    "aria-sort",
    /ending/,
  );
  await cell(page, 3, COL.salary).click();
  await page.keyboard.press("F2");
  const before = await page.locator(".gridly-editor-input").inputValue();
  // Far from where it stands, whichever way the sort goes.
  await page.locator(".gridly-editor-input").fill(Number(before) > 100_000 ? "40000" : "200000");
  await page.keyboard.press("Enter");
  for (const key of ["z", "y", "z", "y"]) {
    await page.keyboard.press(mod(key));
    await page.waitForTimeout(500);
    await expect(activeCell(page)).toHaveCount(1);
    expect(await inView(page, "td.gridly-cell-active"), key).toBe(true);
  }
});
