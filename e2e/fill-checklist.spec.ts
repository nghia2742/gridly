import { expect, test, type Page } from "@playwright/test";

// The tasks above the grid of /docs/fill-undo (Name, Team, Score). They tick
// for the real action only. No clipboard, so this runs in every browser.
const COL = { name: 0, team: 1 } as const;

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/fill-undo");
  await expect(cell(page, 0, COL.team)).toBeVisible();
});

const cell = (page: Page, row: number, column: number) =>
  page.locator(`#try-it tbody tr[data-index="${row}"] td`).nth(column);
const task = (page: Page, title: string) =>
  page.locator("#try-it").getByRole("listitem").filter({ hasText: title });
const button = (page: Page, name: string) =>
  page.locator("#try-it").getByRole("button", { name, exact: true });

async function fillDown(page: Page) {
  await cell(page, 0, COL.team).click();
  await page.locator("#try-it .gridly-fill-handle").hover();
  await page.mouse.down();
  await cell(page, 2, COL.team).hover();
  await page.mouse.up();
  await expect(cell(page, 2, COL.team)).toHaveText("Design systems");
}

test("the three tasks tick as the reader fills, undoes and redoes", async ({ page }) => {
  await expect(page.getByText("0 of 3 done.")).toBeVisible();

  await fillDown(page);
  await expect(task(page, "Fill down")).toContainText("Done:");
  await expect(task(page, "Undo the fill")).toContainText("To do:");

  await cell(page, 0, COL.team).click();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(cell(page, 2, COL.team)).toHaveText("Data");
  await expect(task(page, "Undo the fill")).toContainText("Done:");
  await expect(task(page, "Redo it")).toContainText("To do:");

  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(cell(page, 2, COL.team)).toHaveText("Design systems");
  await expect(page.getByText("All three done.")).toBeVisible();

  await button(page, "Start over").click();
  await expect(page.getByText("0 of 3 done.")).toBeVisible();
  await expect(cell(page, 2, COL.team)).toHaveText("Data");
  // A new history: nothing of the last run can be undone.
  await expect(button(page, "Undo")).toBeDisabled();
});

test("the Undo and Redo buttons count too", async ({ page }) => {
  await fillDown(page);
  await button(page, "Undo").click();
  await expect(task(page, "Undo the fill")).toContainText("Done:");
  await button(page, "Redo").click();
  await expect(page.getByText("All three done.")).toBeVisible();
});

test("an edit, its undo and its redo tick nothing", async ({ page }) => {
  await cell(page, 0, COL.name).dblclick();
  await page.locator("#try-it .gridly-editor-input").fill("Ada");
  await page.keyboard.press("Enter");
  await expect(cell(page, 0, COL.name)).toHaveText("Ada");
  await button(page, "Undo").click();
  await expect(cell(page, 0, COL.name)).toHaveText("Maya Chen");
  await cell(page, 0, COL.name).click();
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(cell(page, 0, COL.name)).toHaveText("Ada");
  await expect(page.getByText("0 of 3 done.")).toBeVisible();
});
