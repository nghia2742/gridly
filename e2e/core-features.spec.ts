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

/** The rows in view below the header, by position. */
const rowsInView = (page: Page) =>
  page.evaluate(() => {
    const grid = document.querySelector<HTMLElement>(".gridly-grid")!;
    const top = grid.querySelector("thead")!.getBoundingClientRect().bottom;
    const bottom = grid.getBoundingClientRect().bottom;
    return [...grid.querySelectorAll<HTMLElement>("tbody tr[data-index]")]
      .filter((row) => {
        const box = row.getBoundingClientRect();
        return box.top >= top - 1 && box.bottom <= bottom;
      })
      .map((row) => Number(row.dataset.index));
  });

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
  expect(columns).toBe(19);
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
  await expect(cell(page, 0, 0)).not.toHaveText("Changed");
  // Exported again, the imported table is the same file: every row and column came back.
  const second = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect(await readFile(await (await second).path(), "utf8")).toBe(csv.toString("utf8"));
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

test("a second error in a row is marked in its cell too", async ({ page }) => {
  await openRows(page);
  await page.getByRole("button", { name: "Add row" }).click();
  await expect(rowsOf(page, "Items")).toHaveCount(4);
  await at(page, "Items", 3, 2).click();
  expect(await pasteEvent(page, "many")).toBe(true);
  await expect(at(page, "Items", 3, 2)).toHaveAttribute("aria-invalid", "true");
  // Saving also asks for the name, which nobody filled in.
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(at(page, "Items", 3, 1)).toHaveAttribute("aria-invalid", "true", { timeout: 3000 });
});

test("typing in an editor that was scrolled away shows its row, in 1,000,000 rows", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("/playground?rows=1000000&inspector=0");
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "1000001", {
    timeout: 120_000,
  });
  const grid = page.locator(".gridly-grid");
  await grid.evaluate((e) => (e.scrollTop = e.scrollHeight / 2));
  await expect.poll(() => rowsInView(page)).toEqual(expect.arrayContaining([expect.any(Number)]));
  await expect.poll(async () => (await rowsInView(page))[0]).toBeGreaterThan(400_000);
  const row = (await rowsInView(page))[3]!;
  await cell(page, row, 0).click();
  await page.keyboard.press("F2");
  await page.keyboard.type("a");
  await grid.evaluate((e) => (e.scrollTop = e.scrollHeight * 0.8));
  await expect.poll(async () => (await rowsInView(page))[0]).toBeGreaterThan(700_000);
  await page.keyboard.type("b");
  await page.waitForTimeout(500);
  const near = (await rowsInView(page))[0]!;
  expect(Math.abs(near - row)).toBeLessThan(50);
});

test("a value that has to be unique blocks the save on both rows, and one undo clears it", async ({
  page,
}) => {
  await page.goto("/docs/validation");
  await page.getByRole("button", { name: "Unique", exact: true }).click();
  const example = page.getByRole("group", { name: "Unique values example" });
  const line = (row: number) =>
    example.locator(`tbody tr[data-index="${row}"]`).locator("td").nth(2);
  const invalid = example.locator('td[aria-invalid="true"]');
  // L7 over the L8 of the same order and SKU.
  await line(0).click();
  await page.keyboard.press(mod("c"));
  await expect.poll(() => readClipboard(page)).toBe("L7");
  await line(1).click();
  await page.keyboard.press(mod("v"));
  await expect(line(1)).toContainText("L7");
  await expect(invalid).toHaveCount(2);
  await example.getByRole("button", { name: "Save", exact: true }).click();
  await expect(invalid).toHaveCount(2);
  await expect(example.getByText("1 changed cell")).toBeVisible();
  await line(1).click();
  await page.keyboard.press(mod("z"));
  await expect(line(1)).toHaveText("L8");
  await expect(invalid).toHaveCount(0);
  // The same ID under another SKU is no duplicate.
  await line(2).click();
  await page.keyboard.press(mod("v"));
  await expect(line(2)).toHaveText("L7");
  await expect(invalid).toHaveCount(0);
});

test("clearing a share does not say that the others add up to too much", async ({ page }) => {
  await page.goto("/docs/validation");
  await page.getByRole("button", { name: "All rows", exact: true }).click();
  const example = page.getByRole("group", { name: "Rules over all rows example" });
  const share = example.locator('tbody tr[data-index="0"] td').nth(1);
  await share.click();
  await page.keyboard.press("Delete");
  await expect(share).toHaveAttribute("aria-invalid", "true");
  await expect(example.locator('td[aria-invalid="true"]')).toHaveCount(1);
  // The Code tab of the example holds the same words, hidden.
  const message = example.getByText("add up to more than 100%").filter({ visible: true });
  await expect(message).toHaveCount(0, { timeout: 2_000 });
});

test("a cleared number is refused in plain words", async ({ page }) => {
  await page.goto("/docs/validation");
  await page.getByRole("button", { name: "Built-in", exact: true }).click();
  const example = page.getByRole("group", { name: /example$/ }).filter({ visible: true });
  await example.locator('tbody tr[data-index="0"] td').nth(1).click();
  await page.keyboard.press("F2");
  await page.keyboard.press(mod("a"));
  await page.keyboard.press("Delete");
  await page.keyboard.press("Enter");
  await expect(example.getByRole("alert")).toBeVisible();
  await expect(example.getByRole("alert")).not.toContainText("undefined", { timeout: 2_000 });
});
