import { expect, test, type Page } from "@playwright/test";
import { mod, setClipboard } from "./helpers";

// The product table of /docs/bulk-edit: SKU, Name, Stock, Price; rows r1 to r6.
const COL = { sku: 0, name: 1, stock: 2, price: 3 } as const;

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/bulk-edit");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
});

const cell = (page: Page, row: number, column: number) =>
  page.locator(`tbody tr[data-index="${row}"] td`).nth(column);
const errors = (page: Page) => page.locator(".gridly-error-list-item");
const bar = (page: Page) => page.locator("#try-it .gridly-toolbar-status");

/** Save from the keyboard: the bar above the grid is one Tab stop, and End goes to Save. */
async function pressSave(page: Page) {
  await tabTo(page, "[role=toolbar] button", undefined, "Shift+Tab");
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: "Save", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
}

/** Moves focus with Tab (or Shift+Tab for the bar above the grid) until the focused element matches `selector` and, if given, has that text. */
async function tabTo(page: Page, selector: string, text?: string, key = "Tab", limit = 40) {
  for (let step = 0; step < limit; step++) {
    const found = await page.evaluate(
      ({ css, label }) => {
        const active = document.activeElement;
        return !!active && active.matches(css) && (!label || active.textContent?.trim() === label);
      },
      { css: selector, label: text ?? "" },
    );
    if (found) return;
    await page.keyboard.press(key);
  }
  throw new Error(`Tab never reached ${selector} ${text ?? ""}`);
}

/** Types into the focused cell: F2 opens the editor, Enter commits. */
async function typeInto(page: Page, text: string) {
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await expect(input).toBeVisible();
  await input.fill(text);
  await input.press("Enter");
  await expect(input).toHaveCount(0);
}

async function pasteAt(page: Page, row: number, column: number, text: string) {
  await setClipboard(page, text);
  await cell(page, row, column).click();
  await page.keyboard.press(mod("v"));
}

test("Phase 2 exit: paste a block with errors, go to each error, fix it and save once", async ({
  page,
}) => {
  // The first click only puts focus in the grid; every step after it uses the keyboard.
  await pasteAt(page, 0, COL.stock, "abc\n-5\n20");
  await expect(errors(page)).toHaveCount(2);
  await expect(bar(page)).toHaveText("3 changed cells");

  // Fix the errors one by one: Tab to the list, Enter on an error, edit the cell it lands on.
  for (const fixed of ["7", "9"]) {
    await tabTo(page, ".gridly-error-list-item");
    await page.keyboard.press("Enter");
    await expect(page.locator("td.gridly-cell-active")).toHaveClass(/gridly-cell-invalid/);
    await typeInto(page, fixed);
  }
  await expect(errors(page)).toHaveCount(0);
  await expect(cell(page, 0, COL.stock)).toHaveText("7");
  await expect(cell(page, 1, COL.stock)).toHaveText("9");

  await pressSave(page);
  await expect(bar(page)).toContainText("Saved");
  // The saved rows are the new original: nothing is left to save and the values stay.
  await expect(bar(page)).toHaveText("No changes · Saved");
  await expect(cell(page, 2, COL.stock)).toHaveText("20");
  await expect(cell(page, 0, COL.stock)).toHaveText("7");
});

test("an error in a row the filter hides still blocks the save and can be reached", async ({
  page,
}) => {
  await pasteAt(page, 0, COL.stock, "abc");
  await expect(errors(page)).toHaveCount(1);

  // Hide row 0 (Green tea) by filtering the names down to cups.
  await page.getByRole("button", { name: /^Name column options/ }).click();
  await page.getByLabel("Filter Name").fill("cup");
  await expect(page.locator("tbody tr[data-index]")).toHaveCount(2);
  await expect(page.getByText("Green tea")).toHaveCount(0);
  await page.keyboard.press("Escape");

  await pressSave(page);
  await expect(bar(page)).toContainText("Fix the errors first");

  await tabTo(page, ".gridly-error-list-item");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Green tea")).toBeVisible();
  await expect(page.locator("td.gridly-cell-active")).toHaveClass(/gridly-cell-invalid/);
});

test("one undo takes back a whole paste, errors included", async ({ page }) => {
  await pasteAt(page, 0, COL.stock, "abc\n-5\n20");
  await expect(errors(page)).toHaveCount(2);
  await page.keyboard.press(mod("z"));
  await expect(errors(page)).toHaveCount(0);
  await expect(bar(page)).toHaveText("No changes");
  await expect(cell(page, 0, COL.stock)).toHaveText("120");
  await page.keyboard.press(mod("Shift+z"));
  await expect(errors(page)).toHaveCount(2);
});

test("a server error lands on its cell and clears once the value is fixed", async ({ page }) => {
  await pasteAt(page, 4, COL.price, "150");
  await expect(errors(page)).toHaveCount(0);

  await pressSave(page);
  await expect(bar(page)).toContainText("Some cells were rejected");
  await expect(errors(page)).toHaveCount(1);
  await expect(errors(page).first()).toContainText("The server allows up to $100");

  await tabTo(page, ".gridly-error-list-item");
  await page.keyboard.press("Enter");
  await typeInto(page, "99");
  await expect(errors(page)).toHaveCount(0);

  await pressSave(page);
  await expect(bar(page)).toContainText("Saved");
});

test("the Undo and Redo buttons step through edits through form.undo and form.redo", async ({
  page,
}) => {
  const undoButton = page.getByRole("button", { name: "Undo", exact: true });
  const redoButton = page.getByRole("button", { name: "Redo", exact: true });
  const original = await cell(page, 0, COL.name).innerText();
  await expect(undoButton).toBeDisabled();
  await expect(redoButton).toBeDisabled();

  await cell(page, 0, COL.name).click();
  await typeInto(page, "First");
  await cell(page, 1, COL.name).click();
  await typeInto(page, "Second");
  await expect(undoButton).toBeEnabled();
  await expect(redoButton).toBeDisabled();
  await expect(bar(page)).toContainText("2 changed cells");

  await undoButton.click();
  await expect(cell(page, 1, COL.name)).not.toHaveText("Second");
  await expect(cell(page, 0, COL.name)).toHaveText("First");
  await expect(redoButton).toBeEnabled();
  // The click leaves focus on the button.
  await expect(undoButton).toBeFocused();

  await undoButton.click();
  await expect(cell(page, 0, COL.name)).toHaveText(original);
  await expect(undoButton).toBeDisabled();
  await expect(bar(page)).toContainText("No changes");

  await redoButton.click();
  await expect(cell(page, 0, COL.name)).toHaveText("First");
  await redoButton.click();
  await expect(cell(page, 1, COL.name)).toHaveText("Second");
  await expect(redoButton).toBeDisabled();
  // The grid has the accessible name the demo gives it.
  await expect(page.getByRole("grid", { name: "Products" })).toBeVisible();
});
