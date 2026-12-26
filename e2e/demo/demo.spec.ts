import { expect, test, type Page } from "@playwright/test";
import { COL, cell, mod, openPlayground, setClipboard } from "../helpers";

// Records docs/assets/gridly-demo.webm, about half a minute of the playground:
// sort, filter, edit, drag to fill, undo, then paste with errors, fix them and save.

const OUTPUT = "docs/assets/gridly-demo.webm";
const pause = (page: Page, ms = 700) => page.waitForTimeout(ms);

// Playwright videos have no mouse pointer; draw one so the viewer sees where it goes.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener("DOMContentLoaded", () => {
      const dot = document.createElement("div");
      dot.style.cssText =
        "position:fixed;z-index:2147483647;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;" +
        "background:rgba(239,68,68,.55);border:2px solid #fff;pointer-events:none;transition:transform .1s;left:-50px;top:-50px";
      document.body.append(dot);
      document.addEventListener("mousemove", (event) => {
        dot.style.left = `${event.clientX}px`;
        dot.style.top = `${event.clientY}px`;
      });
      document.addEventListener("mousedown", () => (dot.style.transform = "scale(.7)"));
      document.addEventListener("mouseup", () => (dot.style.transform = ""));
    });
  });
});

/** Scrolls until a demo's toolbar and table sit just under the site header. */
async function frame(page: Page) {
  const table = page.locator(".site-ui-fragment").first();
  await table.evaluate((element) => {
    const header = parseFloat(getComputedStyle(element).getPropertyValue("--header-height"));
    const top = element.getBoundingClientRect().top + window.scrollY - header - 8;
    window.scrollTo({ top, behavior: "smooth" });
  });
  await pause(page, 1200);
  await expect(table).toBeInViewport({ ratio: 1 });
}

async function typeInCell(page: Page, text: string) {
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await expect(input).toBeVisible();
  await input.press(mod("a"));
  await input.pressSequentially(text, { delay: 80 });
  await pause(page, 300);
  await input.press("Enter");
  await expect(input).toHaveCount(0);
}

test("demo video", async ({ page }) => {
  // 1. The 10,000-row playground: sort, filter, edit, fill and undo.
  await openPlayground(page);
  await pause(page, 1000);
  await frame(page);

  const sort = page.locator('th[data-column-id="name"] .gridly-header-sort');
  await sort.click();
  await pause(page);
  await sort.click();
  await pause(page);

  await page.getByRole("button", { name: /^Role column options/ }).click();
  await pause(page, 500);
  const filter = page.getByLabel("Filter Role");
  await filter.click();
  await filter.pressSequentially("Designer", { delay: 90 });
  await pause(page, 1000);
  await filter.fill("");
  await pause(page, 500);
  await page.keyboard.press("Escape");
  await expect(filter).toBeHidden();
  await pause(page);

  await cell(page, 0, COL.role).click();
  await typeInCell(page, "Lead");
  await pause(page);

  await cell(page, 0, COL.role).click();
  const handle = page.locator(".gridly-fill-handle");
  await expect(handle).toBeVisible();
  const from = await handle.boundingBox();
  const to = await cell(page, 4, COL.role).boundingBox();
  if (!from || !to) throw new Error("fill handle or target cell is not visible");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2, { steps: 10 });
  await page.mouse.down();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 25 });
  await pause(page, 400);
  await page.mouse.up();
  for (const row of [1, 2, 3, 4]) await expect(cell(page, row, COL.role)).toHaveText("Lead");
  await pause(page, 1000);

  await page.keyboard.press(mod("z"));
  await expect(cell(page, 4, COL.role)).not.toHaveText("Lead");
  await pause(page, 1200);

  // 2. The bulk-edit form: paste a block with errors, fix each from the error list, save once.
  await page.goto("/docs/bulk-edit");
  const stock = 2;
  const grid = page.locator(".gridly-grid").first();
  await expect(grid.locator("tbody tr[data-index]").first()).toBeVisible();
  await pause(page, 500);
  await frame(page);

  await setClipboard(page, "abc\n-5\n20");
  await cell(page, 0, stock).click();
  await pause(page, 400);
  await page.keyboard.press(mod("v"));
  const errors = page.locator(".gridly-error-list-item");
  await expect(errors).toHaveCount(2);
  await pause(page, 1500);

  for (const value of ["7", "9"]) {
    await errors.first().click();
    await expect(page.locator("td.gridly-cell-active")).toHaveClass(/gridly-cell-invalid/);
    await pause(page, 500);
    await typeInCell(page, value);
    await pause(page, 600);
  }
  await expect(errors).toHaveCount(0);

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("#try-it .gridly-toolbar-status")).toHaveText("No changes · Saved");
  await pause(page, 2000);

  const video = page.video();
  await page.close();
  await video?.saveAs(OUTPUT);
});
