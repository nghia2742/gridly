import { expect, test, type Page } from "@playwright/test";
import { mod, readClipboard, setClipboard } from "./helpers";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const COLUMN = { task: 0, status: 1, priority: 2, done: 3 } as const;

/** Only the table under "Several types in one table": the page has another grid above it. */
const table = (page: Page) => page.locator("#several-types-in-one-table");
const cell = (page: Page, row: number, column: number) =>
  table(page).locator(`tbody tr[data-index="${row}"] td`).nth(column);

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/cell-types");
  await page.getByRole("button", { name: "Select and checkbox", exact: true }).click();
  await expect(cell(page, 0, 0)).toBeVisible();
});

test("a select cell shows a label, saves a chosen option and cancels with Escape", async ({
  page,
}) => {
  await expect(cell(page, 1, COLUMN.status)).toHaveText("In progress");
  await cell(page, 0, COLUMN.status).click();
  await page.keyboard.press("F2");
  const select = page.locator("select.gridly-editor-select");
  await expect(select).toBeFocused();
  await select.selectOption("done");
  await select.press("Enter");
  await expect(select).toHaveCount(0);
  await expect(cell(page, 0, COLUMN.status)).toHaveText("Done");
  await expect(cell(page, 0, COLUMN.status)).toHaveClass(/gridly-cell-changed/);
  // Enter went on to the cell below.
  await expect(page.locator("td.gridly-cell-active")).toHaveText("In progress");

  await page.keyboard.press("F2");
  await select.selectOption("open");
  await select.press("Escape");
  await expect(select).toHaveCount(0);
  await expect(cell(page, 1, COLUMN.status)).toHaveText("In progress");
});

test("a select can be picked with the mouse and keeps a numeric value", async ({ page }) => {
  await cell(page, 0, COLUMN.priority).dblclick();
  const select = page.locator("select.gridly-editor-select");
  await select.selectOption({ label: "High" });
  await select.press("Enter");
  await expect(cell(page, 0, COLUMN.priority)).toHaveText("High");
  await cell(page, 0, COLUMN.priority).click();
  await page.keyboard.press(mod("c"));
  expect(await readClipboard(page)).toBe("1");
});

test("the empty choice of a select is named, and clears the cell", async ({ page }) => {
  await cell(page, 0, COLUMN.priority).dblclick();
  const select = page.locator("select.gridly-editor-select");
  await expect(select.locator("option")).toHaveText(["No selection", "High", "Medium", "Low"]);
  await select.selectOption({ label: "No selection" });
  await select.press("Enter");
  await expect(select).toHaveCount(0);
  await expect(cell(page, 0, COLUMN.priority)).toHaveText("");
  await expect(cell(page, 0, COLUMN.priority)).not.toHaveClass(/gridly-cell-invalid/);
});

test("Space toggles a checkbox cell, and Ctrl+Z undoes it", async ({ page }) => {
  const done = cell(page, 0, COLUMN.done);
  await expect(done.locator(".gridly-checkbox")).toHaveAttribute("data-checked", "false");
  await done.click();
  await page.keyboard.press("Space");
  await expect(done.locator(".gridly-checkbox")).toHaveAttribute("data-checked", "true");
  await expect(page.locator(".gridly-editor-checkbox")).toHaveCount(0);
  await expect(done).toHaveClass(/gridly-cell-changed/);
  await page.keyboard.press(mod("z"));
  await expect(done.locator(".gridly-checkbox")).toHaveAttribute("data-checked", "false");
});

test("the checkbox editor toggles with Space, saves with Enter and cancels with Escape", async ({
  page,
}) => {
  const done = cell(page, 1, COLUMN.done);
  await done.click();
  await page.keyboard.press("F2");
  const box = page.locator("input.gridly-editor-checkbox");
  await expect(box).toBeFocused();
  await expect(box).not.toBeChecked();
  await box.press("Space");
  await expect(box).toBeChecked();
  await box.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(done.locator(".gridly-checkbox")).toHaveAttribute("data-checked", "false");

  await page.keyboard.press("F2");
  await box.press("Space");
  await box.press("Enter");
  await expect(box).toHaveCount(0);
  await expect(done.locator(".gridly-checkbox")).toHaveAttribute("data-checked", "true");
});

test("paste converts labels and booleans, and marks text that is not a choice", async ({
  page,
}) => {
  await cell(page, 0, COLUMN.status).click();
  await setClipboard(page, "In progress\tHigh\tyes\nnope\t\tmaybe");
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 0, COLUMN.status)).toHaveText("In progress");
  await expect(cell(page, 0, COLUMN.priority)).toHaveText("High");
  await expect(cell(page, 0, COLUMN.done).locator(".gridly-checkbox")).toHaveAttribute(
    "data-checked",
    "true",
  );
  await expect(cell(page, 1, COLUMN.status)).toHaveText("nope");
  await expect(cell(page, 1, COLUMN.status)).toHaveClass(/gridly-cell-invalid/);
  await expect(cell(page, 1, COLUMN.done)).toHaveText("maybe");
  await expect(cell(page, 1, COLUMN.done)).toHaveClass(/gridly-cell-invalid/);
});
