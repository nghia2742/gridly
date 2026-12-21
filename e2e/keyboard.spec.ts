import { expect, test } from "@playwright/test";
import { COL, activeCell, cell, editCell, openPlayground } from "./helpers";

test.beforeEach(async ({ page }) => openPlayground(page));

test("a click makes the cell active and arrow keys move it", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  await expect(activeCell(page)).toHaveText("Designer");
  await page.keyboard.press("ArrowDown");
  await expect(activeCell(page)).toHaveText("Engineer");
  await page.keyboard.press("ArrowRight");
  await expect(activeCell(page)).toHaveText("Platform");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowLeft");
  await expect(activeCell(page)).toHaveText("Designer");
});

test("Shift+Arrow extends a range from the active cell", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(page.locator("td.gridly-cell-selected")).toHaveCount(4);
});

test("F2 edits a cell, Enter commits it and the cell is marked as changed", async ({ page }) => {
  await editCell(page, 0, COL.role, "Architect");
  await expect(cell(page, 0, COL.role)).toHaveText("Architect");
  await expect(cell(page, 0, COL.role)).toHaveClass(/gridly-cell-changed/);
  await expect(page.getByRole("status").filter({ hasText: "1" }).first()).toBeVisible();
});

test("Escape cancels an edit and keeps the cell active", async ({ page }) => {
  await cell(page, 1, COL.role).click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await input.fill("Nope");
  await input.press("Escape");
  await expect(input).toHaveCount(0);
  await expect(cell(page, 1, COL.role)).toHaveText("Engineer");
  await expect(cell(page, 1, COL.role)).not.toHaveClass(/gridly-cell-changed/);
  await expect(activeCell(page)).toHaveText("Engineer");
});

test("typing in the editor does not move the grid's active cell", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await input.fill("Ab");
  await input.press("ArrowLeft");
  await expect(input).toBeVisible();
  await input.press("Escape");
  await expect(activeCell(page)).toHaveText("Designer");
});
