import { expect, test, type Locator, type Page } from "@playwright/test";
import { COL, cell, editCell, openPlayground } from "./helpers";

/** Far enough to hide the start of a cell; the rest still fits its message in any font. */
const SCROLL = 30;

test.beforeEach(async ({ page }) => {
  await openPlayground(page);
  // The message ignores the pointer, which would also hide it from elementFromPoint.
  await page.addStyleTag({ content: ".gridly-cell-error { pointer-events: auto !important; }" });
  // Rows start below the fold. A click scrolls them in, but WebKit stops at the
  // edge of the window and leaves the message under the cell outside it.
  await page.locator(".gridly-grid").evaluate((grid) => grid.scrollIntoView({ block: "center" }));
});

async function pinLeft(page: Page, name: string) {
  await page.getByRole("button", { name: new RegExp(`^${name} column options`) }).click();
  // Name starts pinned, and pressing a pressed side unpins.
  const left = page.getByRole("button", { name: "Pin left" });
  if ((await left.getAttribute("aria-pressed")) !== "true") await left.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

const scrollGrid = (page: Page, left: number, top = 0) =>
  page.locator(".gridly-grid").evaluate(
    (grid, to) => {
      grid.scrollLeft = to.left;
      grid.scrollTop = to.top;
    },
    { left, top },
  );

/** Whether the element is what the user sees `x` pixels from its left edge, halfway down. */
const isOnTop = (target: Locator, x: number) =>
  target.evaluate((element, offset) => {
    const rect = element.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + offset, rect.top + rect.height / 2);
    if (hit === null) throw new Error("The point is outside the window");
    return element.contains(hit);
  }, x);

/** The whole message is visible, starting at the edge of the pinned Name column. */
async function expectBesidePinned(page: Page, message: Locator) {
  const pinned = await cell(page, 2, COL.name).boundingBox();
  const box = await message.boundingBox();
  if (!pinned || !box) throw new Error("Not rendered");
  expect(Math.abs(box.x - (pinned.x + pinned.width))).toBeLessThanOrEqual(1);
  expect(await isOnTop(message, 5)).toBe(true);
  expect(await isOnTop(message, box.width - 5)).toBe(true);
}

test("a cell with an error scrolls under a pinned column, and its message moves beside it", async ({
  page,
}) => {
  await pinLeft(page, "Name");
  await editCell(page, 2, COL.email, "maya.taken1@example.com");
  await cell(page, 2, COL.email).click();
  const message = page.locator(".gridly-cell-error");
  await expect(message).toBeVisible();

  await scrollGrid(page, SCROLL);
  await expect.poll(() => isOnTop(cell(page, 2, COL.email), 20)).toBe(false);
  expect(await isOnTop(cell(page, 2, COL.email), 100)).toBe(true);
  await expectBesidePinned(page, message);

  // Hidden together with its cell, not left behind over the pinned column.
  await scrollGrid(page, 235);
  await expect.poll(() => isOnTop(message, 5)).toBe(false);
  expect(await isOnTop(message, 100)).toBe(false);
});

test("an open editor scrolls under a pinned column, and its message moves beside it", async ({
  page,
}) => {
  await pinLeft(page, "Name");
  await cell(page, 2, COL.email).click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await input.fill("nope");
  await input.press("Enter");
  const message = page.locator(".gridly-editor-error");
  await expect(message).toBeVisible();

  await scrollGrid(page, SCROLL);
  await expect.poll(() => isOnTop(input, 20)).toBe(false);
  await expectBesidePinned(page, message);
});

test("the message of a pinned cell covers the next row, and the header covers the message", async ({
  page,
}) => {
  await pinLeft(page, "Email");
  await editCell(page, 2, COL.email, "maya.taken1@example.com");
  await cell(page, 2, COL.email).click();
  const message = page.locator(".gridly-cell-error");
  await expect(message).toBeVisible();
  expect(await isOnTop(message, 20)).toBe(true);

  const rowHeight = (await cell(page, 0, COL.email).boundingBox())?.height ?? 0;
  await scrollGrid(page, 0, rowHeight * 3.5);
  await expect(message).toBeAttached();
  await expect.poll(() => isOnTop(message, 20)).toBe(false);
});
