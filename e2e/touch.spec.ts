import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";
import { COL, activeCell, cell, openPlayground, setting } from "./helpers";

// Touch emulation: Chromium only. Playwright's `touchscreen.tap` and the DevTools
// `Input.dispatchTouchEvent` go through the browser's real input pipeline (hit
// testing, gesture recognition, scroll) but no physical device: see
// docs/agents/testing.md for what that does not prove.
test.skip(({ browserName }) => browserName !== "chromium", "touch input is driven through CDP");

test.use({ hasTouch: true, isMobile: true, viewport: { width: 1000, height: 900 } });

test.beforeEach(async ({ page }) => openPlayground(page));

/**
 * The middle of an element in viewport coordinates, which is what touch points
 * are. Scroll the element into view first: scrolling after measuring moves the target.
 */
const center = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("element has no box");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

async function touch(
  session: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd",
  point?: { x: number; y: number },
) {
  await session.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" || point === undefined ? [] : [point],
  });
}

/** A finger down, optional path, up; `hold` waits before the first move. */
async function gesture(
  page: Page,
  from: { x: number; y: number },
  path: { x: number; y: number }[],
  hold = 0,
) {
  const session = await page.context().newCDPSession(page);
  await touch(session, "touchStart", from);
  if (hold > 0) await page.waitForTimeout(hold);
  for (const point of path) {
    await touch(session, "touchMove", point);
    await page.waitForTimeout(16);
  }
  await touch(session, "touchEnd");
  await session.detach();
}

const scroller = (page: Page) => page.locator(".gridly-grid");
const scrollTop = (page: Page) => scroller(page).evaluate((element) => element.scrollTop);
const selected = (page: Page) => page.locator("td.gridly-cell-selected");

test("the emulated device reports a coarse pointer and cells are finger-sized", async ({
  page,
}) => {
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
  const box = await cell(page, 1, COL.role).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
});

test("a tap selects a cell; a tap on the active cell opens the editor", async ({ page }) => {
  const target = cell(page, 1, COL.role);
  await target.tap();
  await expect(activeCell(page)).toHaveText("Engineer");
  await expect(page.locator(".gridly-editor-input")).toHaveCount(0);
  // Slower than a double tap.
  await page.waitForTimeout(600);
  await target.tap();
  const input = page.locator(".gridly-editor-input");
  await expect(input).toBeVisible();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("Engineer");
});

test("a double tap on another cell opens its editor", async ({ page }) => {
  const target = cell(page, 2, COL.role);
  await target.tap();
  await target.tap();
  await expect(page.locator(".gridly-editor-input")).toBeVisible();
});

test("a swipe scrolls the grid and selects nothing", async ({ page }) => {
  await cell(page, 2, COL.role).tap();
  const before = await scrollTop(page);
  await cell(page, 4, COL.role).scrollIntoViewIfNeeded();
  const start = await center(cell(page, 4, COL.role));
  await gesture(page, start, [
    { x: start.x, y: start.y - 40 },
    { x: start.x, y: start.y - 120 },
    { x: start.x, y: start.y - 200 },
  ]);
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(before + 50);
  await expect(selected(page)).toHaveCount(1);
});

test("a long press then a drag selects a range without scrolling the grid", async ({ page }) => {
  await cell(page, 1, COL.role).scrollIntoViewIfNeeded();
  const from = await center(cell(page, 1, COL.role));
  const to = await center(cell(page, 3, COL.team));
  const before = await scrollTop(page);
  await gesture(page, from, [from, to, { x: to.x, y: to.y + 1 }], 650);
  await expect(selected(page)).toHaveCount(6);
  expect(await scrollTop(page)).toBe(before);
  await expect(page.locator(".gridly-editor-input")).toHaveCount(0);
});

test("the fill handle can be dragged by touch", async ({ page }) => {
  const source = cell(page, 0, COL.role);
  const first = (await source.innerText()).trim();
  await source.scrollIntoViewIfNeeded();
  await source.tap();
  const handle = page.locator(".gridly-fill-handle");
  await expect(handle).toBeVisible();
  const from = await center(handle);
  const to = await center(cell(page, 3, COL.role));
  await gesture(page, from, [
    { x: from.x, y: from.y + 20 },
    { x: to.x, y: to.y },
    { x: to.x, y: to.y + 1 },
  ]);
  for (const row of [1, 2, 3]) await expect(cell(page, row, COL.role)).toHaveText(first);
});

test("a column can be resized by touch", async ({ page }) => {
  const header = page.locator('th[data-column-id="role"]');
  const handle = header.locator(".gridly-resize-handle");
  await header.scrollIntoViewIfNeeded();
  const before = (await header.boundingBox())?.width ?? 0;
  const from = await center(handle);
  await gesture(page, from, [
    { x: from.x + 20, y: from.y },
    { x: from.x + 60, y: from.y },
    { x: from.x + 80, y: from.y },
  ]);
  await expect
    .poll(async () => (await header.boundingBox())?.width ?? 0)
    .toBeGreaterThan(before + 40);
});

test("a tap on the dots opens the column menu, not a resize", async ({ page }) => {
  await page.getByRole("button", { name: "Role column options" }).tap();
  await expect(page.locator(".gridly-column-menu")).toBeVisible();
});

test("the resize and fill handles have finger-sized hit areas", async ({ page }) => {
  await cell(page, 0, COL.role).tap();
  const sizes = await page.evaluate(() => {
    const area = (selector: string) => {
      const element = document.querySelector(selector) as HTMLElement;
      const style = getComputedStyle(element, "::after");
      return { w: parseFloat(style.width), h: parseFloat(style.height) };
    };
    return { fill: area(".gridly-fill-handle"), resize: area(".gridly-resize-handle") };
  });
  expect(sizes.fill.w).toBeGreaterThanOrEqual(44);
  expect(sizes.fill.h).toBeGreaterThanOrEqual(44);
  expect(sizes.resize.w).toBeGreaterThanOrEqual(44);
});

test("touch works with virtualized columns on a wide grid", async ({ page }) => {
  await page.goto("/playground?columns=120");
  // The settings start closed at this width: open them to read one, then close them again.
  const settings = page.getByRole("button", { name: "Settings", exact: true });
  await settings.click();
  await expect(setting(page, "Columns", "120")).toBeChecked();
  await settings.click();
  const cellAt = (row: number, column: number) =>
    page.locator(`tbody tr[data-index="${row}"] td[data-column-index="${column}"]`);
  const target = cellAt(1, 1);
  await target.scrollIntoViewIfNeeded();
  await target.tap();
  await expect(page.locator("td.gridly-cell-active")).toHaveCount(1);
  // Scroll sideways so the first columns unmount, then select a range by long press.
  await scroller(page).evaluate((element) => {
    element.scrollLeft = 6000;
  });
  const mounted = page.locator("tbody tr[data-index='1'] td[data-column-index]");
  // Column 0 is pinned and stays; the scrolling ones before the view are gone.
  await expect(cellAt(1, 2)).toHaveCount(0);
  // Two neighbours well inside the view, clear of the pinned columns.
  const inView = await mounted.evaluateAll((cells) =>
    cells
      .filter(
        (el) => el.getBoundingClientRect().left > 400 && el.getBoundingClientRect().right < 900,
      )
      .map((el) => Number((el as HTMLElement).dataset.columnIndex)),
  );
  const first = inView[0] as number;
  const from = await center(cellAt(1, first));
  const to = await center(cellAt(2, first + 1));
  await gesture(page, from, [from, to, { x: to.x, y: to.y + 1 }], 650);
  await expect(selected(page)).toHaveCount(4);
});
