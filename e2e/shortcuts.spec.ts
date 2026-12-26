import { expect, test, type Locator, type Page } from "@playwright/test";
import { cell, mod, openPlayground } from "./helpers";

// Every shortcut of /docs/keyboard that no other file covers, with its edges. The list of
// shortcuts and their proofs is docs/qa/shortcuts.md. The clipboard keys need Chromium and are
// in clipboard.spec.ts and core-features.spec.ts.

const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) await page.keyboard.press(key);
};
const active = (page: Page) => page.locator("td.gridly-cell-active");
const selected = (page: Page) => page.locator("td.gridly-cell-selected");
const editor = (page: Page) => page.locator(".gridly-editor-input");

/** The displayed row and column of the active cell. */
const position = (page: Page) =>
  active(page).evaluate((td: HTMLTableCellElement): [number, number] => [
    Number(td.closest("tr")!.dataset.index),
    [...td.parentElement!.querySelectorAll("td.gridly-cell")].indexOf(td),
  ]);

/** The active cell has the focus and is at this displayed row and column. */
async function expectActive(page: Page, row: number, column: number): Promise<void> {
  await expect(active(page)).toHaveCount(1);
  await expect(active(page)).toBeFocused();
  await expect.poll(() => position(page)).toEqual([row, column]);
}

/** The Members grid of /docs/editing: ten rows of Name, Team, Score and Status. */
async function openMembers(page: Page): Promise<(row: number, column: number) => Locator> {
  await page.goto("/docs/editing");
  const grid = page.getByRole("grid", { name: "Member directory" });
  await expect(grid.locator("tbody tr[data-index]").first()).toBeVisible();
  return (row, column) => grid.locator(`tbody tr[data-index="${row}"] td`).nth(column);
}

/** The grid of /docs/cell-types, with one column for each cell type. */
const TYPE = { name: 0, active: 3, date: 4, options: 8, city: 9, notes: 10, link: 11 } as const;
async function openTypes(page: Page): Promise<(row: number, column: number) => Locator> {
  await page.goto("/docs/cell-types");
  const grid = page.getByRole("grid", { name: "One column for each cell type" });
  await expect(grid.locator("tbody tr[data-index]").first()).toBeVisible();
  return (row, column) => grid.locator(`tbody tr[data-index="${row}"] td`).nth(column);
}

test.describe("move and select", () => {
  const LAST_COLUMN = 11;
  const LAST_ROW = 9_999;

  test.beforeEach(async ({ page }) => openPlayground(page));

  test("arrow keys stop at the edges", async ({ page }) => {
    await cell(page, 0, 0).click();
    await press(page, "ArrowUp", "ArrowLeft");
    await expectActive(page, 0, 0);
    await press(page, mod("End"), "ArrowDown", "ArrowRight");
    await expectActive(page, LAST_ROW, LAST_COLUMN);
  });

  test("Home and End go to the ends of the row", async ({ page }) => {
    await cell(page, 2, 1).click();
    await press(page, "End");
    await expectActive(page, 2, LAST_COLUMN);
    await press(page, "Home");
    await expectActive(page, 2, 0);
  });

  test("Ctrl+Home and Ctrl+End go to the corners of the grid", async ({ page }) => {
    await cell(page, 2, 1).click();
    await press(page, mod("End"));
    await expectActive(page, LAST_ROW, LAST_COLUMN);
    await press(page, mod("Home"));
    await expectActive(page, 0, 0);
  });

  test("Ctrl+Arrow goes to the edge", async ({ page }) => {
    await cell(page, 2, 1).click();
    await press(page, mod("ArrowRight"));
    await expectActive(page, 2, LAST_COLUMN);
    await press(page, mod("ArrowLeft"));
    await expectActive(page, 2, 0);
    await press(page, mod("ArrowDown"));
    await expectActive(page, LAST_ROW, 0);
    await press(page, mod("ArrowUp"));
    await expectActive(page, 0, 0);
  });

  test("the Command key works like Ctrl", async ({ page }) => {
    await cell(page, 2, 1).click();
    await press(page, "Meta+End");
    await expectActive(page, LAST_ROW, LAST_COLUMN);
    await press(page, "Meta+Home");
    await expectActive(page, 0, 0);
  });

  test("Page Down and Page Up move one screen and come back", async ({ page }) => {
    await cell(page, 0, 1).click();
    await press(page, "PageDown");
    await expect(cell(page, 0, 1)).not.toHaveClass(/gridly-cell-active/);
    const row = await active(page).evaluate((td) => Number(td.closest("tr")!.dataset.index));
    expect(row).toBeGreaterThan(3);
    expect(row).toBeLessThan(60);
    await expectActive(page, row, 1);
    await press(page, "PageDown");
    await expectActive(page, row * 2, 1);
    await press(page, "PageUp", "PageUp", "PageUp");
    await expectActive(page, 0, 1);
  });

  test("Enter moves down a row", async ({ page }) => {
    await cell(page, 0, 1).click();
    await press(page, "Enter");
    await expectActive(page, 1, 1);
  });

  test("Escape clears the selection and the active cell", async ({ page }) => {
    await cell(page, 0, 1).click();
    await press(page, "Shift+ArrowDown");
    await expect(selected(page)).toHaveCount(2);
    await press(page, "Escape");
    await expect(selected(page)).toHaveCount(0);
    await expect(active(page)).toHaveCount(0);
  });

  test("Tab goes into the cells, back to the active one, and out", async ({ page }) => {
    // From the last button of the headers, the next stop is the first cell.
    await page.locator("[data-column-menu]").last().focus();
    await press(page, "Tab");
    await expect(cell(page, 0, 0)).toBeFocused();
    await press(page, "ArrowDown", "ArrowRight");
    await expectActive(page, 1, 1);
    // Escape lets go of the cell, so the next Tab is the browser's.
    await press(page, "Escape", "Tab");
    await expect(page.locator("tbody :focus")).toHaveCount(0);
    // Escape forgot the cell, so the way back in is at the first one.
    await press(page, "Shift+Tab");
    await expect(page.locator("tbody :focus")).toHaveCount(1);
  });

  test("Tab goes from cell to cell and on to the next row", async ({ page }) => {
    await cell(page, 0, 0).click();
    const columns = await page.locator('tbody tr[data-index="0"] td.gridly-cell').count();
    for (let step = 0; step < columns; step++) await press(page, "Tab");
    await expectActive(page, 1, 0);
    await press(page, "Shift+Tab");
    await expectActive(page, 0, columns - 1);
    await press(page, "Shift+Tab");
    await expectActive(page, 0, columns - 2);
    // Before the first cell there is nothing: the focus leaves the cells.
    await cell(page, 0, 0).click();
    await press(page, "Shift+Tab");
    await expect(page.locator("tbody :focus")).toHaveCount(0);
  });
});

test("Shift with Home, End, Ctrl+Arrow and Page Down selects up to there", async ({ page }) => {
  const at = await openMembers(page);
  await at(1, 1).click();
  await press(page, "Shift+End");
  await expect(selected(page)).toHaveCount(3);
  await press(page, "Shift+Home");
  await expect(selected(page)).toHaveCount(2);
  await at(1, 1).click();
  await press(page, mod("Shift+ArrowDown"));
  await expect(at(9, 1)).toHaveClass(/gridly-cell-selected/);
  await expect(at(0, 1)).not.toHaveClass(/gridly-cell-selected/);
  await at(1, 1).click();
  await press(page, mod("Shift+Home"));
  await expect(selected(page)).toHaveCount(4);
  await at(0, 1).click();
  await press(page, "Shift+PageDown");
  await expect(at(1, 1)).toHaveClass(/gridly-cell-selected/);
  await expect(at(0, 0)).not.toHaveClass(/gridly-cell-selected/);
});

test("Ctrl+A selects every cell of the grid and no text of the page", async ({ page }) => {
  const at = await openMembers(page);
  await at(4, 2).click();
  await press(page, mod("a"));
  await expect(at(0, 0)).toHaveClass(/gridly-cell-selected/);
  await expect(at(0, 3)).toHaveClass(/gridly-cell-selected/);
  await press(page, "Delete");
  await expect(at(0, 1)).toHaveText("");
  await press(page, mod("End"));
  await expect(at(9, 1)).toHaveText("");
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
});

test.describe("edit", () => {
  test("Delete and Backspace empty the selected cells in one undo step", async ({ page }) => {
    const at = await openMembers(page);
    const before = [await at(0, 0).innerText(), await at(1, 0).innerText()];
    for (const key of ["Delete", "Backspace"]) {
      await at(0, 0).click();
      await press(page, "Shift+ArrowDown", key);
      // An empty name is an error, so the cells show its message instead.
      await expect(at(0, 0)).not.toContainText(before[0]!);
      await expect(at(1, 0)).not.toContainText(before[1]!);
      await press(page, mod("z"));
      await expect(at(0, 0)).toHaveText(before[0]!);
      await expect(at(1, 0)).toHaveText(before[1]!);
    }
  });

  test("Space ticks a checkbox cell and types in a text cell", async ({ page }) => {
    const at = await openTypes(page);
    const box = at(0, TYPE.active).locator("[data-checked]");
    await at(0, TYPE.active).click();
    const before = await box.getAttribute("data-checked");
    await press(page, "Space");
    await expect(box).not.toHaveAttribute("data-checked", before!);
    await at(0, TYPE.name).click();
    await press(page, "Space");
    await expect(editor(page)).toHaveValue(" ");
    await press(page, "Escape");
    await expect(at(0, TYPE.name)).toHaveText("Maya Chen");
  });

  test("Enter keeps an invalid value open, Tab saves and leaves", async ({ page }) => {
    const at = await openMembers(page);
    await at(0, 0).click();
    await press(page, "F2");
    await editor(page).fill("");
    await press(page, "Enter");
    await expect(editor(page)).toHaveAttribute("aria-invalid", "true");
    await editor(page).fill("Saved with Tab");
    await press(page, "Tab");
    await expect(editor(page)).toHaveCount(0);
    await expect(at(0, 0)).toHaveText("Saved with Tab");
  });

  test("Enter and Tab save and go on to the next cell, with Shift the other way", async ({
    page,
  }) => {
    const at = await openMembers(page);
    await at(1, 0).click();
    for (const [text, key, row, column] of [
      ["Right", "Tab", 1, 1],
      ["Left", "Shift+Tab", 1, 0],
      ["Down", "Enter", 2, 0],
      ["Up", "Shift+Enter", 1, 0],
    ] as const) {
      const from = at(...(await position(page)));
      await page.keyboard.type(text);
      await press(page, key);
      await expect(editor(page)).toHaveCount(0);
      await expect(from).toHaveText(text);
      await expectActive(page, row, column);
      await expect(selected(page)).toHaveCount(1);
    }
    // At the edge the edit is saved and the cell stays.
    await at(9, 0).click();
    await page.keyboard.type("Last");
    await press(page, "Enter");
    await expect(at(9, 0)).toHaveText("Last");
    await expectActive(page, 9, 0);
  });

  test("Tab goes through the parts of a date before it leaves the cell", async ({ page }) => {
    // Month, day and year are parts of the field in most browsers, but not in WebKit on Linux.
    // Asked of a plain field, so that a bug in the grid does not look like a browser without them.
    await page.setContent('<input type="date"><input>');
    const plain = page.locator("input").first();
    await plain.focus();
    await press(page, "Tab");
    const hasParts = await plain.evaluate((input) => input === document.activeElement);

    const at = await openTypes(page);
    await at(1, TYPE.date).click();
    if (!hasParts) {
      await press(page, "F2", "Tab");
      await expectActive(page, 1, TYPE.date + 1);
      return;
    }
    await press(page, "Delete", "F2", "1", "Tab", "2", "Tab");
    await page.keyboard.type("2026");
    await expect(editor(page)).toHaveValue("2026-01-02");
    await press(page, "Enter");
    await expect(at(1, TYPE.date)).toHaveText("Jan 2, 2026");
  });

  test("Shift+Enter on a cell goes up", async ({ page }) => {
    const at = await openMembers(page);
    await at(2, 1).click();
    await press(page, "Shift+Enter");
    await expectActive(page, 1, 1);
  });

  test("Alt+Enter and Shift+Enter start a new line in a long text", async ({ page }) => {
    const at = await openTypes(page);
    await at(0, TYPE.notes).click();
    await press(page, "F2");
    await editor(page).fill("one");
    await press(page, "Alt+Enter");
    await page.keyboard.type("two");
    await press(page, "Shift+Enter");
    await page.keyboard.type("three");
    await expect(editor(page)).toHaveValue("one\ntwo\nthree");
    await press(page, "Enter");
    await expect(editor(page)).toHaveCount(0);
    await expect(at(0, TYPE.notes)).toContainText("three");
  });

  test("arrows, Space, Enter and Escape work in a list of options", async ({ page }) => {
    const at = await openTypes(page);
    await at(0, TYPE.options).click();
    await press(page, "F2");
    const options = page.getByRole("listbox", { name: "Options" }).getByRole("option");
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
    // Page Down goes to the last choice of a short list, Page Up back to the first.
    await press(page, "PageDown");
    await expect(options.last()).toHaveAttribute("data-active", "");
    await press(page, "PageUp");
    await expect(options.first()).toHaveAttribute("data-active", "");
    await press(page, "Space");
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "false");
    await press(page, "ArrowDown", "ArrowDown", "Space");
    await expect(options.nth(2)).toHaveAttribute("aria-selected", "true");
    const [, second, third] = await options.allInnerTexts();
    await press(page, "Enter");
    await expect(at(0, TYPE.options)).toHaveText(`${second}, ${third}`);

    const city = await at(0, TYPE.city).innerText();
    await at(0, TYPE.city).click();
    await press(page, "F2", "ArrowDown", "Escape");
    await expect(editor(page)).toHaveCount(0);
    await expect(at(0, TYPE.city)).toHaveText(city);
  });

  test("Ctrl+Enter opens the address of a link cell", async ({ page, context }) => {
    await context.route("https://example.com/**", (route) => route.fulfill({ body: "opened" }));
    const at = await openTypes(page);
    await at(0, TYPE.link).click();
    const opened = context.waitForEvent("page");
    await press(page, mod("Enter"));
    await (await opened).waitForURL(/^https:\/\/example\.com/);
    await expect(at(0, TYPE.link)).toHaveClass(/gridly-cell-active/);
  });

  test("the menu key opens the right-click menu", async ({ page }) => {
    await page.goto("/docs/rows");
    const name = page.getByRole("grid", { name: "Items" }).locator("tbody td").nth(1);
    await name.click();
    await press(page, "ContextMenu");
    const menu = page.getByRole("menu", { name: "Row actions" });
    await expect(menu.getByRole("menuitem", { name: "Cut" })).toBeFocused();
    // Left and Right go through the top row, Tab closes the menu.
    await press(page, "ArrowRight");
    await expect(menu.getByRole("menuitem", { name: "Copy", exact: true })).toBeFocused();
    await press(page, "ArrowLeft", "Tab");
    await expect(menu).toHaveCount(0);
    await expect(name).toBeFocused();
  });
});

test.describe("headers", () => {
  const header = (page: Page, id: string) => page.locator(`th[data-column-id="${id}"]`);
  const sort = (page: Page, id: string) => header(page, id).locator(".gridly-header-sort");
  const menuButton = (page: Page, id: string) => page.locator(`[data-column-menu="${id}"]`);

  test.beforeEach(async ({ page }) => openPlayground(page));

  test("Tab stops at the sort and menu buttons of each header", async ({ page }) => {
    await sort(page, "email").focus();
    await press(page, "Tab");
    await expect(menuButton(page, "email")).toBeFocused();
    await press(page, "Tab");
    await expect(sort(page, "role")).toBeFocused();
  });

  test("Enter and Space sort by a column", async ({ page }) => {
    await sort(page, "role").focus();
    await press(page, "Enter");
    await expect(header(page, "role")).toHaveAttribute("aria-sort", "ascending");
    await press(page, "Space");
    await expect(header(page, "role")).toHaveAttribute("aria-sort", "descending");
    await expect(sort(page, "role")).toBeFocused();
  });

  test("Shift+Enter sorts by one more column", async ({ page }) => {
    await sort(page, "role").focus();
    await press(page, "Enter");
    await expect(header(page, "role")).toHaveAttribute("aria-sort", "ascending");
    await sort(page, "team").focus();
    await press(page, "Shift+Enter");
    await expect(header(page, "team").locator("[data-sort]")).toHaveAttribute("data-sort", "asc");
    await expect(header(page, "role").locator("[data-sort]")).toHaveAttribute("data-sort", "asc");
  });

  test("Enter and Space open the column menu, Escape closes it", async ({ page }) => {
    const panel = page.getByRole("dialog");
    for (const key of ["Enter", "Space"]) {
      await menuButton(page, "name").focus();
      await press(page, key);
      await expect(panel).toBeVisible();
      await press(page, "Escape");
      await expect(panel).toHaveCount(0);
      await expect(menuButton(page, "name")).toBeFocused();
    }
  });

  test("Enter in a filter field applies it", async ({ page }) => {
    await menuButton(page, "name").click();
    await page.getByRole("dialog").getByRole("textbox").first().fill("Maya");
    await press(page, "Enter");
    await expect(cell(page, 1, 0)).toContainText("Maya");
  });

  test("Enter in a filter field closes the menu", async ({ page }) => {
    await menuButton(page, "name").click();
    await page.getByRole("dialog").getByRole("textbox").first().fill("Maya");
    await press(page, "Enter");
    await expect(cell(page, 1, 0)).toContainText("Maya");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("Escape cancels a drag", () => {
  const center = async (target: Locator) => {
    const box = await target.boundingBox();
    if (!box) throw new Error("the target is not visible");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  /** Presses on `from`, moves to `to`, and leaves the button down. */
  async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
    const start = await center(from);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    await page.mouse.move(to.x, to.y, { steps: 8 });
  }

  test.beforeEach(async ({ page }) => openPlayground(page));

  test("a fill", async ({ page }) => {
    await cell(page, 0, 2).click();
    await drag(page, page.locator(".gridly-fill-handle"), await center(cell(page, 3, 2)));
    await expect(page.locator(".gridly-cell-fill-target")).toHaveCount(3);
    await press(page, "Escape");
    await expect(page.locator(".gridly-cell-fill-target")).toHaveCount(0);
    await page.mouse.up();
    await expect(cell(page, 1, 2)).toHaveText("Engineer");
  });

  test("a resize", async ({ page }) => {
    const email = page.locator('th[data-column-id="email"]');
    const width = async () => Math.round((await email.boundingBox())!.width);
    const before = await width();
    const handle = email.locator(".gridly-resize-handle");
    const { x, y } = await center(handle);
    await drag(page, handle, { x: x + 80, y });
    await expect.poll(width).toBeGreaterThan(before + 40);
    await press(page, "Escape");
    await expect.poll(width).toBe(before);
    await page.mouse.up();
    await expect.poll(width).toBe(before);
  });

  test("a column move", async ({ page }) => {
    const order = () =>
      page
        .locator("th[data-column-id]")
        .evaluateAll((all) => all.map((th) => (th as HTMLElement).dataset.columnId));
    const before = await order();
    const role = page.locator('th[data-column-id="role"] .gridly-header-label');
    const to = await center(page.locator('th[data-column-id="location"]'));
    await drag(page, role, to);
    await expect(page.locator(".gridly-drop-indicator")).toHaveCount(1);
    await press(page, "Escape");
    await expect(page.locator(".gridly-drop-indicator")).toHaveCount(0);
    await page.mouse.up();
    expect(await order()).toEqual(before);
    // The same drag without Escape does move the column.
    await drag(page, role, to);
    await expect(page.locator(".gridly-drop-indicator")).toHaveCount(1);
    await page.mouse.up();
    await expect.poll(order).not.toEqual(before);
  });
});

test("arrows, Home and End move along the menu bar", async ({ page }) => {
  await openPlayground(page);
  const tools = page.getByRole("toolbar").first().locator("[data-gridly-tool]");
  await tools.first().focus();
  await press(page, "ArrowRight");
  await expect(tools.nth(1)).toBeFocused();
  await press(page, "End");
  await expect(tools.last()).toBeFocused();
  await press(page, "ArrowRight");
  await expect(tools.first()).toBeFocused();
  await press(page, "ArrowLeft", "Home");
  await expect(tools.first()).toBeFocused();
});

test("Enter and Shift+Enter step through the matches of a search", async ({ page }) => {
  await page.goto("/docs/find");
  await page.getByRole("grid", { name: "Orders to search" }).locator("tbody td").first().click();
  await press(page, mod("f"));
  const bar = page.getByRole("search", { name: "Find in grid" });
  const find = bar.getByRole("textbox", { name: "Find", exact: true });
  await expect(find).toBeFocused();
  await find.fill("open");
  await press(page, "Enter");
  const first = await bar.getByRole("status").innerText();
  await press(page, "Enter");
  await expect(bar.getByRole("status")).not.toHaveText(first);
  await press(page, "Shift+Enter");
  await expect(bar.getByRole("status")).toHaveText(first);
  await press(page, "Escape");
  await expect(bar).toHaveCount(0);
  await expect(active(page)).toBeFocused();
});

test("a field outside the cells keeps its own keys", async ({ page }) => {
  const at = await openMembers(page);
  const name = await at(0, 0).innerText();
  await at(0, 0).click();
  await press(page, mod("f"));
  const find = page.getByRole("textbox", { name: "Find", exact: true });
  await find.fill("abc");
  await press(page, "Home", "Delete", "End", "Backspace", mod("a"), "Delete");
  await expect(find).toHaveValue("");
  await expect(at(0, 0)).toHaveText(name);
  await expect(selected(page)).toHaveCount(1);
});
