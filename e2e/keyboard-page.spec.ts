import { expect, test, type Locator, type Page } from "@playwright/test";

// Every key /docs/keyboard lists, pressed on the table that page offers for it.
test.beforeEach(async ({ page }) => {
  await page.goto("/docs/keyboard");
});

const grid = (page: Page, name: string) => page.getByRole("grid", { name });
const cell = (table: Locator, text: string) =>
  table.getByRole("gridcell", { name: text, exact: true }).first();
const active = (table: Locator) => table.locator("td.gridly-cell-active");
const selected = (table: Locator) => table.locator("td.gridly-cell-selected");
const says = (table: Locator) =>
  table.locator("xpath=ancestor::div[@data-ui][1]").locator(":scope > p");

test("move and select keys", async ({ page }) => {
  const table = grid(page, "People to move around in");
  const keys = (...presses: string[]) =>
    presses.reduce((done, key) => done.then(() => page.keyboard.press(key)), Promise.resolve());
  await cell(table, "Platform").click();

  await keys("ArrowDown");
  await expect(active(table)).toHaveText("Data");
  await keys("ArrowRight", "ArrowLeft", "ArrowUp");
  await expect(active(table)).toHaveText("Platform");
  await keys("Shift+ArrowDown", "Shift+ArrowRight");
  await expect(selected(table)).toHaveCount(4);
  await keys("Home");
  await expect(active(table)).toHaveText("Jon Bell");
  await keys("End");
  await expect(active(table)).toHaveText("78");
  await keys("Control+Home");
  await expect(active(table)).toHaveText("Maya Chen");
  await keys("Control+End");
  await expect(active(table)).toHaveText("69");
  await keys("Control+ArrowUp");
  await expect(active(table)).toHaveText("92");
  await keys("Control+ArrowLeft");
  await expect(active(table)).toHaveText("Maya Chen");
  await keys("PageDown");
  await expect(active(table)).not.toHaveText("Maya Chen");
  await keys("PageUp");
  await expect(active(table)).toHaveText("Maya Chen");
  await keys("Enter");
  await expect(active(table)).toHaveText("Jon Bell");
  await keys("Shift+Space");
  await expect(table.locator("tr.gridly-row-selected")).toHaveCount(1);
  await expect(says(table)).toContainText("Select the row");
  await keys("Control+a");
  await expect(selected(table).first()).toBeVisible();
  await expect(says(table)).toContainText("Select all cells");
  await keys("Escape");
  await expect(selected(table)).toHaveCount(0);
  await expect(active(table)).toHaveCount(0);
  // The first Shift+Tab goes to the first cell, the next one out of the cells.
  await keys("Shift+Tab", "Shift+Tab", "Tab");
  await expect(says(table)).toContainText("Go into the cells");
});

test("edit keys on a cell and in an open editor", async ({ page }) => {
  const table = grid(page, "Tasks to edit");
  const editor = table.locator("[data-gridly-editor] :is(input, textarea)").first();
  await cell(table, "Draft the brief").click();

  await page.keyboard.press("F2");
  await expect(editor).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(says(table)).toContainText("Close without saving");

  await page.keyboard.type("Plan");
  await page.keyboard.press("Enter");
  await expect(cell(table, "Plan")).toBeVisible();
  await expect(says(table)).toContainText("Save");

  await cell(table, "Plan").click();
  await page.keyboard.press("F2");
  await editor.fill("Outline");
  await page.keyboard.press("Tab");
  await expect(cell(table, "Outline")).toBeVisible();
  await expect(says(table)).toContainText("Save and move right");

  await cell(table, "Two pages.").click();
  await page.keyboard.press("F2");
  await page.keyboard.press("End");
  await page.keyboard.press("Alt+Enter");
  await page.keyboard.type("More");
  await expect(editor).toHaveValue("Two pages.\nMore");
  await expect(says(table)).toContainText("Start a new line");
  await page.keyboard.press("Shift+Enter");
  await expect(editor).toHaveValue("Two pages.\nMore\n");
  await page.keyboard.press("Enter");
  await expect(editor).toHaveCount(0);

  const box = table.locator(".gridly-checkbox").nth(1);
  await box.locator("xpath=ancestor::td[1]").click();
  const before = await box.getAttribute("data-checked");
  await page.keyboard.press("Space");
  await expect(box).not.toHaveAttribute("data-checked", before ?? "");
  await expect(says(table)).toContainText("Tick or untick");

  await cell(table, "Docs").click();
  await page.keyboard.press("F2");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("PageDown");
  await expect(says(table)).toContainText("Skip through choices");
  await page.keyboard.press("PageUp");
  await page.keyboard.press("Space");
  await expect(says(table)).toContainText("Tick or untick a choice");
  await page.keyboard.press("Enter");
  await expect(editor).toHaveCount(0);
  await expect(says(table)).toContainText("Choose and save");

  await cell(table, "Review colors").click();
  await page.keyboard.press("Delete");
  await expect(active(table)).toHaveText("");
  await page.keyboard.press("Control+z");
  await expect(active(table)).toHaveText("Review colors");
  await page.keyboard.press("Backspace");
  await expect(active(table)).toHaveText("");

  await cell(table, "T-3").click();
  await page.keyboard.press("Shift+F10");
  await expect(page.locator(".gridly-row-menu")).toBeVisible();
  await page.keyboard.press("Escape");

  // Ctrl + Enter opens the address in a new tab.
  await page.context().route("https://example.com/**", (route) => route.fulfill({ body: "ok" }));
  await cell(table, "T-1").click();
  for (let step = 0; step < 5; step += 1) await page.keyboard.press("ArrowRight");
  const opened = page.waitForEvent("popup");
  await page.keyboard.press("Control+Enter");
  await (await opened).close();
  await expect(says(table)).toContainText("Open the address");
});

test("find and replace keys", async ({ page }) => {
  const table = grid(page, "Members to search");
  await cell(table, "Maya Chen").click();
  await page.keyboard.press("Control+f");
  const field = page.getByRole("textbox", { name: "Find", exact: true });
  await expect(field).toBeFocused();
  await field.fill("Platform");
  const bar = page.locator(".gridly-find-bar");
  await page.keyboard.press("Enter");
  await expect(bar).toContainText("2 of 2");
  await page.keyboard.press("Shift+Enter");
  await expect(bar).toContainText("1 of 2");
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(active(table)).toBeFocused();
  await expect(says(table)).toContainText("Close find");
});

test("column header keys and cancelling a drag", async ({ page }) => {
  const table = grid(page, "Members to sort and filter");
  const header = (name: string) =>
    table.locator("thead").getByRole("button", { name, exact: true });
  const names = table.locator("tbody tr td:first-child");

  await header("Name").focus();
  await page.keyboard.press("Enter");
  await expect(names.first()).toHaveText("Elena Voss");
  await page.keyboard.press("Space");
  await expect(names.first()).toHaveText("Theo Martin");
  await header("Team").focus();
  await page.keyboard.press("Shift+Enter");
  await expect(table.locator("th[aria-sort]")).toHaveCount(2);
  await expect(says(table)).toContainText("Sort by one more column");
  await page.keyboard.press("Tab");
  await expect(says(table)).toContainText("Go to the headers");

  // Its name says so once the column is filtered.
  const options = table.locator("thead").getByRole("button", { name: /^Name column options/ });
  await options.focus();
  await page.keyboard.press("Enter");
  const menu = page.locator(".gridly-column-menu");
  await expect(menu).toBeVisible();
  await menu.getByRole("textbox").first().fill("Maya");
  await page.keyboard.press("Enter");
  await expect(menu).toHaveCount(0);
  await expect(names).toHaveCount(1);
  await expect(options).toBeFocused();
  await page.keyboard.press("Space");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(says(table)).toContainText("Close the menu");

  const heads = table.locator("thead th");
  const from = (await heads.first().boundingBox())!;
  const to = (await heads.last().boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width - 5, to.y + to.height / 2, { steps: 8 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(table.locator("th").first()).toContainText("Name");
  await expect(says(table)).toContainText("Cancel the drag");
});

test.describe("clipboard and history keys", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "needs clipboard permissions");

  test("copy, cut, paste, undo and redo", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const table = grid(page, "Members to copy and paste");
    await cell(table, "Maya Chen").click();
    await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("Control+c");
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("Maya Chen\tDesign systems");
    await cell(table, "Luca Rossi").click();
    await page.keyboard.press("Control+v");
    await expect(cell(table, "Maya Chen")).toHaveCount(1);
    await expect(table.getByRole("gridcell", { name: "Maya Chen" })).toHaveCount(2);
    await page.keyboard.press("Control+z");
    await expect(table.getByRole("gridcell", { name: "Maya Chen" })).toHaveCount(1);
    await page.keyboard.press("Control+Shift+z");
    await expect(table.getByRole("gridcell", { name: "Maya Chen" })).toHaveCount(2);
    await page.keyboard.press("Control+z");
    await page.keyboard.press("Control+y");
    await expect(table.getByRole("gridcell", { name: "Maya Chen" })).toHaveCount(2);
    await page.keyboard.press("Control+x");
    await expect(table.getByRole("gridcell", { name: "Maya Chen" })).toHaveCount(1);
    await expect(says(table)).toContainText("Cut");
  });
});
