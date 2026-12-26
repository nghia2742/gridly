import { expect, test } from "@playwright/test";
import { COL, cell, mod, openPlayground, setClipboard } from "./helpers";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });
test.beforeEach(async ({ page }) => openPlayground(page));

test("a pasted block with errors keeps them, lists them and blocks the save", async ({ page }) => {
  await setClipboard(page, "abc\n2000000\n50000");
  await cell(page, 0, COL.salary).click();
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 0, COL.salary)).toHaveClass(/gridly-cell-invalid/);
  await expect(cell(page, 1, COL.salary)).toHaveClass(/gridly-cell-invalid/);
  await expect(cell(page, 2, COL.salary)).not.toHaveClass(/gridly-cell-invalid/);
  await expect(page.locator(".gridly-error-list-item")).toHaveCount(2);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(cell(page, 0, COL.salary)).toHaveClass(/gridly-cell-changed/);
  await expect(page.locator(".gridly-error-list-item")).toHaveCount(2);
});

test("fixing every error lets the save go through once", async ({ page }) => {
  await setClipboard(page, "abc");
  await cell(page, 0, COL.salary).click();
  await page.keyboard.press(mod("v"));
  await expect(page.locator(".gridly-error-list-item")).toHaveCount(1);
  await page.locator(".gridly-error-list-item").first().click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await input.fill("61000");
  await input.press("Enter");
  await expect(page.locator(".gridly-error-list-item")).toHaveCount(0);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  // With nothing to discard the toolbar leaves the button out.
  await expect(page.getByRole("button", { name: "Discard" })).toHaveCount(0);
  await expect(cell(page, 0, COL.salary)).toHaveText("$61,000");
});

test("Discard puts the original values back", async ({ page }) => {
  await setClipboard(page, "Nobody");
  await cell(page, 0, COL.name).click();
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 0, COL.name)).toHaveText("Nobody");
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(cell(page, 0, COL.name)).toHaveText("Maya Chen");
});
