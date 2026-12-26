import { expect, test, type Page } from "@playwright/test";
import { pasteEvent } from "./helpers";

const PRICE = 4;

async function open(page: Page) {
  await page.goto("/docs/pagination");
  const grid = page.getByRole("grid", { name: "Orders in pages" });
  await expect(grid.locator("tbody tr[data-index]")).toHaveCount(10);
  // The first column has the checkboxes.
  const cell = (row: number, column: number) =>
    grid.locator(`tbody tr[data-index="${row}"] td`).nth(column);
  const pager = page.getByRole("navigation", { name: "Pages", exact: true });
  return { grid, cell, pager };
}

test("a paste continues on the next page, and one undo takes it back", async ({ page }) => {
  const { cell, pager } = await open(page);
  await cell(8, 1).click();
  expect(await pasteEvent(page, "One\nTwo\nThree\nFour")).toBe(true);
  await expect(cell(9, 1)).toHaveText("Two");
  await expect(page.getByText("2 rows pasted on other pages")).toBeVisible();
  await pager.getByRole("button", { name: "Next page" }).click();
  await expect(pager).toContainText("Page 2 of 5");
  await expect(cell(1, 1)).toHaveText("Four");

  // Undo from a page the paste did not reach goes to where it changed something.
  await pager.getByRole("button", { name: "Last page" }).click();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(pager).toContainText("Page 1 of 5");
  await expect(cell(8, 1)).toHaveText("Customer 9");
  await pager.getByRole("button", { name: "Next page" }).click();
  await expect(cell(1, 1)).toHaveText("Customer 12");
});

test("changes on two pages are saved together", async ({ page }) => {
  const { cell, pager } = await open(page);
  await cell(0, 1).click();
  await pasteEvent(page, "First");
  await pager.getByRole("button", { name: "Next page" }).click();
  await pager.getByRole("button", { name: "Next page" }).click();
  await expect(pager).toContainText("Page 3 of 5");
  await cell(0, 1).click();
  await pasteEvent(page, "Third");
  await expect(page.getByText("2 changed")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".gridly-toolbar-status")).toContainText("Saved");
});

test("goes to an error on another page", async ({ page }) => {
  const { cell, pager } = await open(page);
  await cell(2, PRICE).click();
  await pasteEvent(page, "a lot");
  await pager.getByRole("button", { name: "Last page" }).click();
  await expect(pager).toContainText("41–48 of 48");
  await pager.getByRole("button", { name: "1 error on other pages" }).click();
  await expect(pager).toContainText("Page 1 of 5");
  await expect(cell(2, PRICE)).toBeFocused();
  await expect(cell(2, PRICE)).toHaveClass(/gridly-cell-invalid/);
});

test("ticks a page, then all pages", async ({ page }) => {
  const { grid, pager } = await open(page);
  await grid.getByRole("checkbox", { name: "Select all rows on this page" }).click();
  await pager.getByRole("button", { name: "Select all 48 rows" }).click();
  await pager.getByRole("button", { name: "Last page" }).click();
  await expect(grid.getByRole("checkbox", { name: "Select row 48", exact: true })).toBeChecked();
});
