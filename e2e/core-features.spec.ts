import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  cell,
  activeCell,
  mod,
  openPlayground,
  pasteEvent,
  readClipboard,
  setClipboard,
} from "./helpers";

// Promises of docs/qa/core-features.md where several features meet. A known bug of
// docs/qa/findings.md is marked test.fail until it is fixed.
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const rowsOf = (page: Page, grid: string) =>
  page.getByRole("grid", { name: grid }).locator("tbody tr[data-index]");
const at = (page: Page, grid: string, row: number, column: number) =>
  rowsOf(page, grid).nth(row).locator("td").nth(column);

async function openRows(page: Page) {
  await page.goto("/docs/rows");
  await expect(rowsOf(page, "Items")).toHaveCount(3);
}

test("every cell type pastes the value it copied", async ({ page }) => {
  const grid = "One column for each cell type";
  await page.goto("/docs/cell-types");
  const stored = page.getByRole("status").filter({ hasText: "stores" });
  await expect(rowsOf(page, grid)).toHaveCount(3);
  const columns = await rowsOf(page, grid).first().locator("td").count();
  expect(columns).toBe(13);
  for (let column = 0; column < columns; column++) {
    await at(page, grid, 0, column).click();
    const value = await stored.innerText();
    await setClipboard(page, "nothing copied");
    await page.keyboard.press(mod("c"));
    await expect.poll(() => readClipboard(page)).not.toBe("nothing copied");
    await at(page, grid, 1, column).click();
    await expect(stored).not.toHaveText(value);
    await page.keyboard.press(mod("v"));
    await expect(stored).toHaveText(value);
  }
});

test("going to another page keeps what was typed", async ({ page }) => {
  const grid = "Orders in pages";
  await page.goto("/docs/pagination");
  await at(page, grid, 0, 1).click();
  await page.keyboard.type("Typed");
  const pager = page.getByRole("navigation", { name: "Pages", exact: true });
  await pager.getByRole("button", { name: "Next page" }).click();
  await expect(pager).toContainText("Page 2 of 5");
  await pager.getByRole("button", { name: "Previous page" }).click();
  await expect(at(page, grid, 0, 1)).toHaveText("Typed");
});

test("filling two numbers counts on", async ({ page }) => {
  await openRows(page);
  await at(page, "Items", 0, 2).click();
  await pasteEvent(page, "10\n20");
  await at(page, "Items", 0, 2).click();
  await page.keyboard.press("Shift+ArrowDown");
  const handle = page.locator(".gridly-fill-handle");
  await handle.scrollIntoViewIfNeeded();
  const from = (await handle.boundingBox())!;
  const to = (await at(page, "Items", 2, 2).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(at(page, "Items", 2, 2)).toHaveText("30");
});

test("undoing every step gives the first table back", async ({ page }) => {
  await openRows(page);
  // The active cell holds the fill handle, which can add a line break to its text.
  const table = async () =>
    (await rowsOf(page, "Items").allInnerTexts()).map((row) => row.split(/\s+/).join(" "));
  const before = await table();
  const sortByName = page
    .getByRole("grid", { name: "Items" })
    .getByRole("button", { name: /^Name/ });
  await sortByName.first().click();
  await expect(at(page, "Items", 0, 1)).toHaveText("Black tea");

  await at(page, "Items", 0, 1).click();
  await pasteEvent(page, "Zebra tea\t7\t$1.25");
  await at(page, "Items", 0, 1).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Duplicate row" }).click();
  await expect(rowsOf(page, "Items")).toHaveCount(4);
  await at(page, "Items", 1, 1).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Delete row" }).click();
  await expect(rowsOf(page, "Items")).toHaveCount(3);

  const undo = page.getByRole("button", { name: "Undo", exact: true });
  for (let step = 0; step < 3; step++) await undo.click();
  await expect(undo).toBeDisabled();
  // Ascending, descending, not sorted.
  await sortByName.first().click();
  await sortByName.first().click();
  await expect.poll(table).toEqual(before);
});

test("undo and redo follow a new row to its real ID", async ({ page }) => {
  await openRows(page);
  await page.getByRole("button", { name: "Add row" }).click();
  await at(page, "Items", 3, 1).click();
  await page.keyboard.type("Mug");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(at(page, "Items", 3, 0)).toHaveText("10");

  await at(page, "Items", 3, 1).click();
  await page.keyboard.press(mod("z"));
  await expect(at(page, "Items", 3, 1)).not.toContainText("Mug");
  await page.keyboard.press(mod("z"));
  await expect(rowsOf(page, "Items")).toHaveCount(3);
  await page.keyboard.press(mod("Shift+z"));
  await page.keyboard.press(mod("Shift+z"));
  await expect(at(page, "Items", 3, 0)).toHaveText("10");
  await expect(at(page, "Items", 3, 1)).toHaveText("Mug");
});

test("an exported CSV imports as the same table", async ({ page }) => {
  await openPlayground(page);
  const before = await page.locator("tbody tr[data-index]").allInnerTexts();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csv = await readFile(await (await download).path());
  // Change the table, so the import has something to put back.
  await cell(page, 0, 0).click();
  await pasteEvent(page, "Changed");
  await expect(cell(page, 0, 0)).toHaveText("Changed");
  await page
    .getByLabel("Import CSV file")
    .setInputFiles({ name: "people.csv", mimeType: "text/csv", buffer: csv });
  await expect.poll(() => page.locator("tbody tr[data-index]").allInnerTexts()).toEqual(before);
});

// BUG-001: these leave nothing selected, and the active cell has to do.
for (const [name, act, text] of [
  [
    "an edit",
    async (page: Page) => {
      await page.keyboard.type("Mint tea");
      await page.keyboard.press("Enter");
      // Enter went on to the next row.
      await page.keyboard.press("ArrowUp");
    },
    "Mint tea",
  ],
  ["a paste", async (page: Page) => void (await pasteEvent(page, "Mint tea")), "Mint tea"],
  [
    "an undo",
    async (page: Page) => {
      await pasteEvent(page, "Mint tea");
      await expect(at(page, "Items", 0, 1)).toHaveText("Mint tea");
      await page.keyboard.press(mod("z"));
    },
    "Green tea",
  ],
] as const) {
  test(`after ${name}, Ctrl+C copies the active cell`, async ({ page }) => {
    await openRows(page);
    await setClipboard(page, "old");
    await at(page, "Items", 0, 1).click();
    await act(page);
    await expect(at(page, "Items", 0, 1)).toHaveText(text);
    await expect(activeCell(page)).toBeFocused();
    await page.keyboard.press(mod("c"));
    await expect.poll(() => readClipboard(page), { timeout: 2_000 }).toBe(text);
  });
}
