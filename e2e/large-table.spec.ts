import { expect, test, type Page } from "@playwright/test";
import { activeCell, cell, COL, mod } from "./helpers";

const ROWS = 1_000_000;
const LAST = ROWS - 1;

test.describe.configure({ timeout: 180_000 });

async function open(page: Page) {
  // The height these journeys were written for; "Fit" depends on the window.
  await page.goto(`/playground?rows=${ROWS}&inspector=0&height=400`);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", String(ROWS + 1), {
    timeout: 120_000,
  });
  await expect(cell(page, 0, COL.name)).toBeVisible();
}

/** Where a row is in the view, below the header; null when it is not mounted. */
const rowTop = (page: Page, index: number) =>
  page.evaluate((index) => {
    const row = document.querySelector(`.gridly-grid tr[data-index="${index}"]`);
    const header = document.querySelector(".gridly-header");
    return row === null || header === null
      ? null
      : row.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
  }, index);

/** A row in the middle of the view, which a short turn of the wheel leaves mounted. */
const middleRow = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector(".gridly-header")!.getBoundingClientRect().bottom;
    for (const row of document.querySelectorAll<HTMLElement>(".gridly-grid tr[data-index]")) {
      const top = row.getBoundingClientRect().top - header;
      if (top >= 150) return { index: Number(row.dataset.index), top };
    }
    return null;
  });

/** Whether a row is whole in the view, between the header and the bottom of the grid. */
const inView = (page: Page, index: number) =>
  page.evaluate((index) => {
    const grid = document.querySelector<HTMLElement>(".gridly-grid")!;
    const row = grid.querySelector(`tr[data-index="${index}"]`);
    if (row === null) return false;
    const box = row.getBoundingClientRect();
    const view = grid.getBoundingClientRect();
    const header = grid.querySelector(".gridly-header")!.getBoundingClientRect();
    return box.top >= header.bottom - 1 && box.bottom <= view.top + grid.clientHeight + 1;
  }, index);

/** Turns the wheel over the grid and waits until the rows have moved and settled. */
async function wheel(page: Page, by: number) {
  const before = await middleRow(page);
  await page.locator(".gridly-grid").hover();
  await page.mouse.wheel(0, by);
  await expect.poll(async () => (await rowTop(page, before!.index)) !== before!.top).toBe(true);
  await page.waitForTimeout(400);
  return before!;
}

/**
 * The wheel moves the rows by as many pixels as it turned. Less than the height of the grid, so
 * the row measured stays mounted.
 */
async function expectWheelMoves(page: Page, by: number) {
  const before = await wheel(page, by);
  const after = await rowTop(page, before.index);
  expect(after).not.toBeNull();
  expect(Math.abs(before.top - after! - by)).toBeLessThanOrEqual(2);
}

test("reaches, edits and scrolls a million rows", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);

  await cell(page, 0, COL.name).click();
  await page.keyboard.press(mod("End"));
  await expect(activeCell(page)).toBeVisible();
  await expect.poll(() => inView(page, LAST)).toBe(true);
  await expect(cell(page, LAST, COL.email)).toContainText(`${ROWS}@example.com`);
  await expect(page.locator(`tr[data-index="${LAST}"]`)).toHaveAttribute(
    "aria-rowindex",
    String(ROWS + 1),
  );

  await page.keyboard.press(mod("Home"));
  await expect.poll(() => inView(page, 0)).toBe(true);
  await page.keyboard.press(mod("ArrowDown"));
  await expect.poll(() => inView(page, LAST)).toBe(true);

  const name = cell(page, LAST, COL.name);
  const before = await name.textContent();
  await name.click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await input.fill("Last Row Edited");
  await input.press("Enter");
  await expect(name).toHaveText("Last Row Edited");
  await page.keyboard.press(mod("z"));
  await expect(name).toHaveText(before!);

  // Arrow and page keys move on from the last row.
  await page.keyboard.press("ArrowUp");
  await expect(page.locator(`tr[data-index="${LAST - 1}"] td.gridly-cell-active`)).toHaveCount(1);
  await page.keyboard.press("PageUp");
  await page.keyboard.press("PageDown");
  await expect(page.locator(`tr[data-index="${LAST - 1}"] td.gridly-cell-active`)).toHaveCount(1);
  await expect.poll(() => inView(page, LAST - 1)).toBe(true);

  // Near the end, up and down again.
  await expectWheelMoves(page, -300);
  await expectWheelMoves(page, -150);
  await expectWheelMoves(page, 250);

  await page.keyboard.press(mod("Home"));
  await expect.poll(() => inView(page, 0)).toBe(true);
  expect(await page.locator(".gridly-grid").evaluate((grid) => grid.scrollTop)).toBe(0);
  // Near the start.
  await expectWheelMoves(page, 300);
  await expectWheelMoves(page, -200);

  // The scrollbar, set to the middle.
  await page.locator(".gridly-grid").evaluate((grid) => {
    grid.scrollTop = (grid.scrollHeight - grid.clientHeight) / 2;
  });
  await expect
    .poll(async () => Math.abs(((await middleRow(page))?.index ?? 0) - ROWS / 2))
    .toBeLessThan(100);
  await expectWheelMoves(page, 100);
  await expectWheelMoves(page, -250);
  await expectWheelMoves(page, 200);
  // Many turns add up to the same, without drift.
  const start = (await middleRow(page))!;
  for (let turn = 0; turn < 20; turn += 1) await wheel(page, 210);
  const reached = (await middleRow(page))!;
  expect(
    Math.abs((reached.index - start.index) * 35 + reached.top - start.top - 4200),
  ).toBeLessThanOrEqual(2);

  // The scrollbar near the start: the wheel still reaches the first row.
  await page.locator(".gridly-grid").evaluate((grid) => (grid.scrollTop = 40_000));
  await page.waitForTimeout(500);
  await expectWheelMoves(page, -300);
  await expectWheelMoves(page, 300);

  // And to both ends.
  await page.locator(".gridly-grid").evaluate((grid) => (grid.scrollTop = grid.scrollHeight));
  await expect.poll(() => inView(page, LAST)).toBe(true);
  await page.locator(".gridly-grid").evaluate((grid) => (grid.scrollTop = 0));
  await expect.poll(() => inView(page, 0)).toBe(true);
  expect(errors).toEqual([]);
});

test("keeps find, drag-selection, totals and pinned columns right at the end", async ({ page }) => {
  await page.goto(`/playground?rows=${ROWS}&inspector=0&totals=1&columns=30&height=400`);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", String(ROWS + 2), {
    timeout: 120_000,
  });
  const grid = page.locator(".gridly-grid");

  // Find a row near the end: Enter goes to it.
  await cell(page, 0, COL.name).click();
  await page.keyboard.press(mod("f"));
  await page.getByRole("textbox", { name: "Find", exact: true }).fill(`${ROWS - 3}@example.com`);
  await expect(page.locator(".gridly-find-status")).toContainText("1 of 1", { timeout: 60_000 });
  await expect.poll(() => inView(page, ROWS - 4)).toBe(true);
  await page.keyboard.press("Escape");

  // Dragging a selection below the grid scrolls on to the last row, above the totals.
  await grid.evaluate((element) => {
    element.scrollTop = element.scrollHeight - element.clientHeight - 600;
  });
  await expect
    .poll(() => middleRow(page).then((row) => row?.index ?? 0))
    .toBeGreaterThan(LAST - 40);
  const from = (await middleRow(page))!.index;
  const box = (await cell(page, from, COL.email).boundingBox())!;
  const view = (await grid.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 25, view.y + view.height + 40, { steps: 5 });
  await expect(cell(page, LAST, COL.email)).toHaveAttribute("aria-selected", "true");
  // The last row is selected as soon as it shows; the scrolling goes on while the button is held.
  await expect
    .poll(() => grid.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
    .toBeLessThanOrEqual(1);
  await page.mouse.up();

  const boxes = await page.evaluate((index) => {
    const grid = document.querySelector<HTMLElement>(".gridly-grid")!;
    const row = grid.querySelector(`tr[data-index="${index}"]`)!.getBoundingClientRect();
    const totals = grid.querySelector("tfoot")!.getBoundingClientRect();
    const header = grid.querySelector(".gridly-header")!.getBoundingClientRect();
    const view = grid.getBoundingClientRect();
    return {
      rowBottom: row.bottom,
      totalsTop: totals.top,
      totalsBottom: totals.bottom,
      headerTop: header.top - view.top,
      bottom: view.top + grid.clientHeight,
    };
  }, LAST);
  expect(Math.abs(boxes.rowBottom - boxes.totalsTop)).toBeLessThanOrEqual(1.5);
  expect(Math.abs(boxes.totalsBottom - boxes.bottom)).toBeLessThanOrEqual(1.5);
  expect(Math.abs(boxes.headerTop)).toBeLessThanOrEqual(1.5);

  // The pinned column stays while the others scroll sideways.
  const pinned = cell(page, LAST, COL.name);
  const left = (await pinned.boundingBox())!.x;
  await grid.evaluate((element) => (element.scrollLeft = 2000));
  await expect.poll(async () => (await pinned.boundingBox())!.x).toBe(left);
});
