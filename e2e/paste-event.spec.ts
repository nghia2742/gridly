import { expect, test } from "@playwright/test";
import { COL, cell, openPlayground, pasteEvent } from "./helpers";

// No clipboard permission is granted: paste must work from the `paste` event
// alone, so this spec runs on Chromium, Firefox and WebKit.
test.beforeEach(async ({ page }) => openPlayground(page));

test("a paste event fills a block without any clipboard permission", async ({ page }) => {
  await cell(page, 2, COL.role).click();
  expect(await pasteEvent(page, "Alpha\tOne\nBeta\tTwo\nGamma\tThree")).toBe(true);
  await expect(cell(page, 2, COL.role)).toHaveText("Alpha");
  await expect(cell(page, 3, COL.team)).toHaveText("Two");
  await expect(cell(page, 4, COL.role)).toHaveText("Gamma");
  await expect(cell(page, 2, COL.role)).toHaveClass(/gridly-cell-changed/);
  // One paste is one undo step.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(cell(page, 2, COL.role)).not.toHaveText("Alpha");
  await expect(cell(page, 4, COL.team)).not.toHaveText("Three");
});

test("a paste into the open editor stays with the browser", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await expect(input).toBeVisible();
  const prevented = await pasteEvent(page, "Pasted");
  expect(prevented).toBe(false);
  await page.keyboard.press("Escape");
  await expect(cell(page, 0, COL.role)).not.toHaveText("Pasted");
});
