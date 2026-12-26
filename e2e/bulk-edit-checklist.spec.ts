import { expect, test, type Page } from "@playwright/test";
import { cell, mod } from "./helpers";

// The tasks above the table of /docs/bulk-edit (SKU, Name, Stock, Price). They
// tick for the real action only.
const COL = { name: 1, stock: 2 } as const;

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/bulk-edit");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
});

const task = (page: Page, title: string) =>
  page.locator("#try-it").getByRole("listitem").filter({ hasText: title });
const errors = (page: Page) => page.locator(".gridly-error-list-item");
const save = (page: Page) => page.getByRole("button", { name: "Save", exact: true });

async function edit(page: Page, row: number, column: number, text: string) {
  await cell(page, row, column).dblclick();
  const input = page.locator(".gridly-editor-input");
  await input.fill(text);
  await input.press("Enter");
  await expect(input).toHaveCount(0);
}

async function pasteSample(page: Page) {
  // The button leaves the focus on the first stock cell, ready for the paste.
  await page.getByRole("button", { name: "Copy a block with errors" }).click();
  await expect(page.getByText("Copied. Now paste into a Stock cell.")).toBeVisible();
  await page.keyboard.press(mod("v"));
  await expect(errors(page)).toHaveCount(2);
}

test("the three tasks tick as the reader pastes, fixes and saves", async ({ page }) => {
  await expect(page.getByText("0 of 3 done.")).toBeVisible();

  await pasteSample(page);
  await expect(task(page, "Paste a block with errors")).toContainText("Done:");
  await expect(task(page, "Fix the errors")).toContainText("To do:");

  await edit(page, 0, COL.stock, "7");
  await expect(errors(page)).toHaveCount(1);
  await expect(task(page, "Fix the errors")).toContainText("To do:");
  await edit(page, 1, COL.stock, "9");
  await expect(errors(page)).toHaveCount(0);
  await expect(task(page, "Fix the errors")).toContainText("Done:");
  await expect(page.getByText("2 of 3 done.")).toBeVisible();

  await save(page).click();
  await expect(page.getByText("All three done.")).toBeVisible();
});

test("an unrelated edit and save tick nothing, and an undo is not a fix", async ({ page }) => {
  await edit(page, 0, COL.name, "Jasmine tea");
  await save(page).click();
  await expect(page.locator("#try-it .gridly-toolbar-status")).toContainText("Saved");
  await expect(page.getByText("0 of 3 done.")).toBeVisible();

  await pasteSample(page);
  // Taking the paste back removes the errors, but nobody fixed them.
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(errors(page)).toHaveCount(0);
  await expect(task(page, "Fix the errors")).toContainText("To do:");
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(errors(page)).toHaveCount(2);
  await cell(page, 0, COL.stock).click();
  await page.keyboard.press(mod("z"));
  await expect(errors(page)).toHaveCount(0);
  await expect(task(page, "Fix the errors")).toContainText("To do:");

  // Discard starts the tasks again. It shows while there is something to discard.
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(errors(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(page.getByText("0 of 3 done.")).toBeVisible();
});
