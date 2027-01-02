import { expect, test, type Page } from "@playwright/test";
import { mod, pasteEvent } from "./helpers";

// Dates and amounts on /docs/cell-types. The line under the grid says what the
// active cell stores.
const PRICE = 6;
const SHARE = 7;
const DUE = 4;

const at = (page: Page, row: number, column: number) =>
  page
    .getByRole("grid", { name: "One column for each cell type" })
    .locator(`tbody tr[data-index="${row}"] td`)
    .nth(column);
const stores = (page: Page, value: string) =>
  expect(page.locator("#several-types-in-one-table p[role=status]").filter({ hasText: "stores" })).toContainText(
    value,
  );

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/cell-types");
  await expect(at(page, 0, 0)).toBeVisible();
});

test("a pasted date is stored as YYYY-MM-DD, and an unclear one is an error", async ({ page }) => {
  await at(page, 0, DUE).click();
  await pasteEvent(page, "14 Mar 2026\n01/02/2026");
  await expect(at(page, 0, DUE)).toHaveText("Mar 14, 2026");
  await stores(page, '"2026-03-14"');
  await expect(at(page, 1, DUE)).toHaveText("01/02/2026");
  await expect(at(page, 1, DUE)).toHaveAttribute("aria-invalid", "true");
  await expect(at(page, 0, DUE)).not.toHaveAttribute("aria-invalid", "true");
  await page.keyboard.press(mod("z"));
  await expect(at(page, 0, DUE)).toHaveText("Feb 1, 2026");
});

test("a pasted amount and percentage are stored as numbers", async ({ page }) => {
  await at(page, 0, PRICE).click();
  await pasteEvent(page, "$2,345.60\t30%\n€10\t5%");
  await expect(at(page, 0, PRICE)).toHaveText("$2,345.60");
  await stores(page, "2345.6");
  // Another currency stays as text with an error.
  await expect(at(page, 1, PRICE)).toHaveAttribute("aria-invalid", "true");
  await at(page, 0, SHARE).click();
  await expect(at(page, 0, SHARE)).toHaveText("30%");
  await stores(page, "0.3");
});

test("a date is edited in the browser's date field", async ({ page }) => {
  await at(page, 0, DUE).click();
  await page.keyboard.press("F2");
  const input = page.locator('input[type="date"]');
  await expect(input).toHaveValue("2026-02-01");
  await input.fill("2026-05-20");
  await input.press("Enter");
  await expect(at(page, 0, DUE)).toHaveText("May 20, 2026");
});

test("Tab goes through the parts of a date before it leaves the cell", async ({
  page,
  browserName,
}) => {
  // Firefox and WebKit have date fields of their own; the parts below are Chromium's.
  test.skip(browserName !== "chromium", "Chromium's date field");
  await at(page, 0, DUE).click();
  await page.keyboard.press("Delete");
  await page.keyboard.press("F2");
  await page.keyboard.type("1");
  await page.keyboard.press("Tab");
  await page.keyboard.type("2");
  await page.keyboard.press("Tab");
  await page.keyboard.type("2026");
  // The year, the button of the calendar, then out to the next cell.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(at(page, 0, DUE)).toHaveText("Jan 2, 2026");
  await expect(at(page, 0, DUE + 1)).toBeFocused();
  await expect(at(page, 0, DUE + 1)).toHaveText("Feb 1, 2026, 9:30 AM");
});
