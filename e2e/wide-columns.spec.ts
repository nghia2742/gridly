import { expect, test, type Page } from "@playwright/test";

// Column virtualization on /playground/wide: 1,000 rows by 120 columns, the first and last
// pinned. No clipboard permission is needed, so this runs on every browser.
const COLUMNS = 120;

test.use({ viewport: { width: 1280, height: 900 } });

const body = (page: Page) => page.locator("tbody");
const mountedCells = (page: Page, row = 0) =>
  page.locator(`tbody tr[data-index="${row}"] td[data-column-index]`);
const cellAt = (page: Page, row: number, column: number) =>
  page.locator(`tbody tr[data-index="${row}"] td[data-column-index="${column}"]`);
const scroller = (page: Page) => page.locator(".gridly-grid");

async function openWide(page: Page, query = "") {
  await page.goto(`/playground/wide${query}`);
  await expect(page.getByTestId("wide-summary")).toContainText("Column virtualization is");
  await expect(body(page).locator("tr[data-index]").first()).toBeVisible();
}

async function pasteEvent(page: Page, text: string) {
  return page.evaluate((value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    const event = new ClipboardEvent("paste", {
      clipboardData: data,
      bubbles: true,
      cancelable: true,
    });
    if (event.clipboardData?.getData("text/plain") !== value) {
      Object.defineProperty(event, "clipboardData", { value: data });
    }
    (document.activeElement ?? document.body).dispatchEvent(event);
    return event.defaultPrevented;
  }, text);
}

test("mounts only the columns in view and keeps the real column count", async ({ page }) => {
  await openWide(page);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-colcount", String(COLUMNS));
  const mounted = await mountedCells(page).count();
  expect(mounted).toBeGreaterThan(5);
  expect(mounted).toBeLessThan(30);
  // Header and rows agree, and the last column (pinned right) is always there.
  await expect(page.locator("th[data-column-id]")).toHaveCount(mounted);
  await expect(cellAt(page, 0, COLUMNS - 1)).toHaveAttribute("aria-colindex", String(COLUMNS));
  await expect(cellAt(page, 0, 0)).toHaveAttribute("aria-colindex", "1");
});

test("mounts every column with virtualization off", async ({ page }) => {
  await openWide(page, "?virtual=0");
  await expect(mountedCells(page)).toHaveCount(0);
  await expect(page.locator("tbody tr[data-index='0'] td")).toHaveCount(COLUMNS);
  await expect(page.getByRole("grid")).not.toHaveAttribute("aria-colcount", /.*/);
});

test("scrolling mounts the columns in view and keeps the pinned ones sticky", async ({ page }) => {
  await openWide(page);
  const grid = scroller(page);
  await grid.evaluate((element) => {
    element.scrollLeft = 6000;
  });
  // About column 54 (140 px for the first column, 110 px for the others).
  await expect(cellAt(page, 0, 54)).toBeVisible();
  await expect(cellAt(page, 0, 1)).toHaveCount(0);
  const box = await grid.boundingBox();
  const first = await cellAt(page, 0, 0).boundingBox();
  const last = await cellAt(page, 0, COLUMNS - 1).boundingBox();
  expect(first && box && Math.abs(first.x - box.x)).toBeLessThan(3);
  expect(last && box && Math.abs(last.x + last.width - (box.x + box.width))).toBeLessThan(20);
  expect(await mountedCells(page).count()).toBeLessThan(30);
});

test("the arrow keys reach columns that are not mounted and scroll them into view", async ({
  page,
}) => {
  await openWide(page);
  await cellAt(page, 0, 0).click();
  for (let step = 0; step < 40; step++) await page.keyboard.press("ArrowRight");
  const active = page.locator("td.gridly-cell-active");
  await expect(active).toHaveAttribute("aria-colindex", "41");
  await expect(active).toBeFocused();
  await expect(active).toBeInViewport({ ratio: 1 });
  const box = await scroller(page).boundingBox();
  const at = await active.boundingBox();
  expect(at && box && at.x >= box.x && at.x + at.width <= box.x + box.width).toBe(true);
  // And back to the start.
  for (let step = 0; step < 40; step++) await page.keyboard.press("ArrowLeft");
  await expect(page.locator("td.gridly-cell-active")).toHaveAttribute("aria-colindex", "1");
  await expect(page.locator("td.gridly-cell-active")).toBeInViewport({ ratio: 1 });
});

test("a selection and a paste cover columns that are not mounted", async ({ page }) => {
  await openWide(page);
  await cellAt(page, 0, 0).click();
  for (let step = 0; step < 30; step++) await page.keyboard.press("Shift+ArrowRight");
  await expect(page.locator("td[aria-selected='true'].gridly-cell-selected").first()).toBeVisible();
  await expect(page.locator("td.gridly-cell-selected[aria-colindex='31']")).toBeVisible();
  // Paste at column 60, which is far outside the first window.
  await page.keyboard.press("Escape");
  await cellAt(page, 1, 0).click();
  for (let step = 0; step < 60; step++) await page.keyboard.press("ArrowRight");
  expect(await pasteEvent(page, "111\t222\n333\t444")).toBe(true);
  await expect(cellAt(page, 1, 60)).toHaveText("111");
  await expect(cellAt(page, 1, 61)).toHaveText("222");
  await expect(cellAt(page, 2, 60)).toHaveText("333");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(cellAt(page, 1, 60)).not.toHaveText("111");
});

test("editing and resizing work next to unmounted columns", async ({ page }) => {
  await openWide(page);
  await cellAt(page, 0, 0).click();
  for (let step = 0; step < 25; step++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await expect(input).toBeVisible();
  await input.fill("42");
  await input.press("Enter");
  await expect(cellAt(page, 0, 25)).toHaveText("42");
  // Widen the column under the cursor: the columns after it move over.
  const header = page.locator('th[data-column-id="c25"]');
  const before = (await header.boundingBox())!;
  const handle = header.locator(".gridly-resize-handle");
  const handleBox = (await handle.boundingBox())!;
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(handleBox.x + 80, handleBox.y + handleBox.height / 2, { steps: 4 });
  await page.mouse.up();
  const after = (await header.boundingBox())!;
  expect(after.width).toBeGreaterThan(before.width + 40);
  const next = (await page.locator('th[data-column-id="c26"]').boundingBox())!;
  expect(Math.abs(next.x - (after.x + after.width))).toBeLessThan(3);
});

test("dragging a selection to the right edge scrolls and selects unmounted columns", async ({
  page,
}) => {
  await openWide(page, "");
  const start = (await cellAt(page, 0, 2).boundingBox())!;
  const box = (await scroller(page).boundingBox())!;
  await page.mouse.move(start.x + 10, start.y + 10);
  await page.mouse.down();
  // Park the pointer past the right edge: the grid scrolls on its own while it is held.
  await page.mouse.move(box.x + box.width - 8, start.y + 10, { steps: 6 });
  await expect
    .poll(() => scroller(page).evaluate((element) => element.scrollLeft), { timeout: 10_000 })
    .toBeGreaterThan(600);
  await page.mouse.up();
  const selected = page.locator("td.gridly-cell-selected");
  const indexes = await selected.evaluateAll((cells) =>
    cells.map((cell) => Number(cell.getAttribute("aria-colindex"))),
  );
  expect(Math.max(...indexes)).toBeGreaterThan(10);
  expect(Math.min(...indexes)).toBe(3);
});
