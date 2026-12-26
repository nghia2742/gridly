import { expect, test, type Page } from "@playwright/test";
import { cell, editCell } from "./helpers";

// The demo on /docs/saving: its server refuses prices over $100 and every change to the glass cup,
// saves the other rows, and forgets everything on a reload. The draft is in localStorage.
const DRAFT = "gridly-draft:docs-saving";
const NAME = 1;
const PRICE = 3;

const bar = (page: Page) => page.locator(".gridly-toolbar-status");
const errors = (page: Page) => page.getByRole("region", { name: "Errors" });
const storedDraft = (page: Page) => page.evaluate((key) => localStorage.getItem(key), DRAFT);

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/saving");
  await expect(cell(page, 0, NAME)).toBeVisible();
});

test("saves the good rows, keeps the refused ones, and restores them after a reload", async ({
  page,
}) => {
  await editCell(page, 0, PRICE, "5");
  await editCell(page, 1, PRICE, "150");
  await editCell(page, 3, NAME, "Tea glass");
  await expect(bar(page)).toContainText("3 changed cells");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(bar(page)).toContainText("2 changed cells");
  await expect(cell(page, 0, PRICE)).not.toHaveClass(/gridly-cell-changed/);
  await expect(cell(page, 1, PRICE)).toHaveAttribute("aria-invalid", "true");
  await expect(cell(page, 3, NAME)).toHaveClass(/gridly-cell-changed/);
  await expect(errors(page).getByRole("button")).toHaveText([
    "Row 4: Someone is counting this product",
    "Row 2, Price: The server allows up to $100",
  ]);

  await page.reload();
  await expect(bar(page)).toContainText("Unsaved changes restored");
  await expect(bar(page)).toContainText("2 changed cells");
  await expect(cell(page, 1, PRICE)).toContainText("150");
  await expect(cell(page, 3, NAME)).toHaveText("Tea glass");
  // The saved row is not part of the draft, and this server has forgotten it.
  await expect(cell(page, 0, PRICE)).not.toHaveClass(/gridly-cell-changed/);

  // A price the server takes: the row of the glass cup is all that is left.
  await editCell(page, 1, PRICE, "15");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(bar(page)).toContainText("1 changed cell");
  await expect(cell(page, 1, PRICE)).not.toHaveClass(/gridly-cell-changed/);
});

test("discarding the draft removes it from the browser", async ({ page }) => {
  await editCell(page, 0, NAME, "Jasmine tea");
  await expect.poll(() => storedDraft(page)).toContain("Jasmine tea");
  await page.getByRole("button", { name: "Discard" }).click();
  await expect.poll(() => storedDraft(page)).toBeNull();
  await page.reload();
  await expect(cell(page, 0, NAME)).toHaveText("Green tea");
  await expect(bar(page)).toHaveText("No changes");
});
