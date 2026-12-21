import { expect, test } from "@playwright/test";
import { COL, cell, editCell, mod, openPlayground } from "./helpers";

// The fill target must be inside the viewport: the mouse cannot drag beyond it.
test.use({ viewport: { width: 1280, height: 1000 } });
test.beforeEach(async ({ page }) => openPlayground(page));

test("undo and redo step through edits with the keyboard", async ({ page }) => {
  await editCell(page, 0, COL.role, "First");
  await editCell(page, 1, COL.role, "Second");
  await page.keyboard.press(mod("z"));
  await expect(cell(page, 1, COL.role)).toHaveText("Engineer");
  await expect(cell(page, 0, COL.role)).toHaveText("First");
  await page.keyboard.press(mod("z"));
  await expect(cell(page, 0, COL.role)).toHaveText("Designer");
  await page.keyboard.press(mod("Shift+z"));
  await expect(cell(page, 0, COL.role)).toHaveText("First");
  await page.keyboard.press(mod("y"));
  await expect(cell(page, 1, COL.role)).toHaveText("Second");
});

test("undo leaves the form clean again", async ({ page }) => {
  await editCell(page, 0, COL.role, "First");
  await expect(page.getByRole("button", { name: "Discard changes" })).toBeEnabled();
  await page.keyboard.press(mod("z"));
  await expect(page.getByRole("button", { name: "Discard changes" })).toBeDisabled();
});

test("a drag on the fill handle copies a value down and undoes in one step", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  const handle = page.locator(".gridly-fill-handle");
  await expect(handle).toBeVisible();
  // Measure after the layout settled, and let the drag listeners attach
  // before the pointer moves, as a person would.
  const from = await handle.boundingBox();
  const to = await cell(page, 3, COL.role).boundingBox();
  if (!from || !to) throw new Error("fill handle or target cell is not visible");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await expect(page.locator(".gridly-cell-fill-target")).toHaveCount(3);
  await page.mouse.up();
  for (const row of [1, 2, 3]) await expect(cell(page, row, COL.role)).toHaveText("Designer");
  await page.keyboard.press(mod("z"));
  await expect(cell(page, 1, COL.role)).toHaveText("Engineer");
  await expect(cell(page, 3, COL.role)).not.toHaveText("Designer");
});
