import { expect, test } from "@playwright/test";
import { COL, cell, editCell, mod, openPlayground, readClipboard, setClipboard } from "./helpers";

// Clipboard access needs a permission in Chromium; Firefox and WebKit do not
// offer it in Playwright, so these journeys run in Chromium only.
test.use({ permissions: ["clipboard-read", "clipboard-write"] });
test.beforeEach(async ({ page }) => openPlayground(page));

test("copy puts a range on the clipboard as tab-separated text", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press(mod("c"));
  // Chromium on Windows turns line feeds on the clipboard into CRLF.
  await expect
    .poll(async () => (await readClipboard(page)).replace(/\r\n/g, "\n"))
    .toBe("Designer\tDesign systems\nEngineer\tPlatform");
});

test("a single copied cell pastes into another cell", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  await page.keyboard.press(mod("c"));
  await cell(page, 3, COL.role).click();
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 3, COL.role)).toHaveText("Designer");
  await expect(cell(page, 3, COL.role)).toHaveClass(/gridly-cell-changed/);
});

test("a block copied from a spreadsheet fills several cells in one step", async ({ page }) => {
  await setClipboard(page, "Alpha\tOne\nBeta\tTwo\nGamma\tThree");
  await cell(page, 2, COL.role).click();
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 2, COL.role)).toHaveText("Alpha");
  await expect(cell(page, 3, COL.team)).toHaveText("Two");
  await expect(cell(page, 4, COL.role)).toHaveText("Gamma");
  // One paste is one undo step.
  await page.keyboard.press(mod("z"));
  await expect(cell(page, 2, COL.role)).not.toHaveText("Alpha");
  await expect(cell(page, 4, COL.team)).not.toHaveText("Three");
});

test("cut copies the cell and clears it", async ({ page }) => {
  await editCell(page, 0, COL.role, "Temp");
  await cell(page, 0, COL.role).click();
  await page.keyboard.press(mod("x"));
  await expect.poll(() => readClipboard(page)).toBe("Temp");
  await expect(cell(page, 0, COL.role)).toHaveText("");
});
