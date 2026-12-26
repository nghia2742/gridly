import { expect, test, type Page } from "@playwright/test";
import { mod, openPlayground, pasteEvent } from "./helpers";

// Adding, pasting, deleting and saving rows on /docs/rows: a form with the columns
// ID, Name (required), Stock and Price, and a pretend server that gives real IDs.
const NAME = 1;
const STOCK = 2;

const grid = (page: Page) => page.getByRole("grid", { name: "Items" });
const rows = (page: Page) => grid(page).locator("tbody tr[data-index]");
const at = (page: Page, row: number, column: number) =>
  rows(page).nth(row).locator("td").nth(column);
/** What the bar above the grid says. */
const says = (page: Page, text: string | RegExp) =>
  expect(page.locator("#try-it .gridly-toolbar-status")).toHaveText(text);

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/rows");
  await expect(rows(page)).toHaveCount(3);
});

test("insert, paste an invalid value, fix it, delete, undo and submit", async ({ page }) => {
  await page.getByRole("button", { name: "Add row" }).click();
  await expect(rows(page)).toHaveCount(4);
  await says(page, "1 added row");
  // The new row has the focus. Its empty name is only an error once the user saves.
  await expect(at(page, 3, 0)).toBeFocused();
  await expect(at(page, 3, NAME)).not.toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await says(page, "1 added row · Fix the errors first");
  await expect(at(page, 3, NAME)).toHaveAttribute("aria-invalid", "true");

  // Two rows on the last one: the second needs a new row. "many" is not a number.
  await at(page, 3, NAME).click();
  expect(await pasteEvent(page, "Tea cup\tmany\t$6.50\nTea spoon\t40\t$2")).toBe(true);
  await expect(rows(page)).toHaveCount(5);
  await expect(at(page, 3, STOCK)).toHaveText("many");
  await expect(at(page, 3, STOCK)).toHaveAttribute("aria-invalid", "true");
  await expect(at(page, 4, 3)).toHaveText("$2.00");

  await at(page, 3, STOCK).click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await input.fill("25");
  await input.press("Enter");
  await expect(at(page, 3, STOCK)).not.toHaveAttribute("aria-invalid", "true");

  // Delete the first row, take it back, and delete the second.
  await at(page, 0, NAME).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Delete row" }).click();
  await expect(rows(page)).toHaveCount(4);
  await page.keyboard.press(mod("z"));
  await expect(rows(page)).toHaveCount(5);
  await expect(at(page, 0, NAME)).toHaveText("Green tea");
  await at(page, 1, NAME).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Delete row" }).click();
  await says(page, /^2 added rows · 1 deleted row/);

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("The server got 0 changed, 2 added and 1 deleted.")).toBeVisible();
  // The temporary IDs are replaced by those of the server.
  await expect(at(page, 2, 0)).toHaveText("10");
  await expect(at(page, 3, 0)).toHaveText("11");
});

test("the row menu works by keyboard", async ({ page }) => {
  await at(page, 1, NAME).click();
  await page.keyboard.press("Shift+F10");
  const menu = page.getByRole("menu", { name: "Row actions" });
  await expect(menu.getByRole("menuitem", { name: "Cut" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(menu.getByRole("menuitem", { name: "Delete row" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(menu).toHaveCount(0);
  await expect(rows(page)).toHaveCount(4);
  await expect(at(page, 2, NAME)).toHaveText("Black tea");

  // Escape closes it and gives the focus back.
  await at(page, 0, NAME).click();
  await page.keyboard.press("Shift+F10");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(at(page, 0, NAME)).toBeFocused();

  // With three rows selected it acts on all of them.
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+F10");
  await page.keyboard.press("End");
  await expect(menu.getByRole("menuitem", { name: "Delete 3 rows" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(rows(page)).toHaveCount(1);
});

test("the playground adds a row at the end of 10,000", async ({ page }) => {
  await openPlayground(page);
  await page.getByRole("button", { name: "Add row" }).click();
  await expect(page.locator('tbody tr[data-index="10000"]')).toBeVisible();
  await expect(page.locator("td.gridly-cell-active")).toBeFocused();
  await expect(page.getByText("1 added row", { exact: false }).first()).toBeVisible();
});
