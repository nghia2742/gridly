import { expect, test } from "@playwright/test";
import { COL, activeCell, cell, openPlayground } from "./helpers";

test.beforeEach(async ({ page }) => openPlayground(page));

const header = (page: import("@playwright/test").Page, id: string) =>
  page.locator(`th[data-column-id="${id}"]`);
const allColumns = (page: import("@playwright/test").Page) =>
  page.getByRole("button", { name: /^All columns/ });
const menu = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name} column options`) });

test("a column hides from its menu, keyboard movement skips it, and the list brings it back", async ({
  page,
}) => {
  await menu(page, "Team").click();
  await page.getByRole("button", { name: "Hide column" }).click();
  await expect(header(page, "team")).toHaveCount(0);
  // Focus moved to the next shown column's menu button.
  await expect(menu(page, "Location")).toBeFocused();
  await expect(page.getByLabel("Grid state")).toContainText("team");

  // Role is followed by Location now.
  await cell(page, 0, COL.role).click();
  await expect(activeCell(page)).toHaveText("Designer");
  await page.keyboard.press("ArrowRight");
  await expect(activeCell(page)).toHaveAttribute("role", "gridcell");
  await expect(activeCell(page)).toHaveText(await cell(page, 0, COL.team).innerText());

  // Showing it again does not need the hidden column's header.
  await menu(page, "Name").click();
  await allColumns(page).click();
  const team = page.getByRole("checkbox", { name: "Team" });
  await expect(team).not.toBeChecked();
  await team.check();
  await expect(header(page, "team")).toHaveCount(1);
  // The first Escape goes back to the settings, the second closes.
  await page.keyboard.press("Escape");
  await expect(allColumns(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the menu fits a low, narrow window and swaps views without closing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await menu(page, "Name").scrollIntoViewIfNeeded();
  await menu(page, "Name").click();
  const dialog = page.getByRole("dialog");
  const inWindow = async () => {
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(600);
    return box;
  };
  // Compact, with the filter condition and Fit to content.
  expect((await inWindow()).height).toBeLessThan(440);

  await allColumns(page).click();
  await expect(page.getByRole("button", { name: "Back from all columns" })).toBeFocused();
  await inWindow();
  await page.getByRole("searchbox", { name: "Find a column" }).fill("rol");
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  await page.getByRole("button", { name: "Back from all columns" }).click();
  await expect(allColumns(page)).toBeFocused();
});

test("the last shown column cannot be hidden", async ({ page }) => {
  await menu(page, "Name").click();
  await allColumns(page).click();
  const boxes = page.getByRole("dialog").getByRole("checkbox");
  const count = await boxes.count();
  // Untick every column but the first, with the menu of the first column.
  for (let index = 1; index < count; index++) await boxes.nth(index).uncheck();
  await expect(page.locator("th[data-column-id]")).toHaveCount(1);
  await page.getByRole("button", { name: "Back from all columns" }).click();
  await expect(page.getByRole("button", { name: "Hide column" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
});

test("the pin in a header unpins its column, by mouse on either side and by keyboard", async ({
  page,
}) => {
  const pin = (name: string) => page.getByRole("button", { name: `Unpin ${name}`, exact: true });

  // Name starts pinned left. A press on the pin must not sort.
  await expect(header(page, "name")).toHaveCSS("position", "sticky");
  await pin("Name").click();
  await expect(pin("Name")).toHaveCount(0);
  await expect(header(page, "name")).toHaveCSS("position", "relative");
  await expect(header(page, "name")).not.toHaveAttribute("aria-sort", /./);
  await expect(menu(page, "Name")).toBeFocused();

  // Pinned right, the resize handle is on the same side as the pin.
  await menu(page, "Role").click();
  await page.getByRole("button", { name: "Pin right" }).click();
  await pin("Role").click();
  await expect(pin("Role")).toHaveCount(0);

  // The header moves back to its place, and focus stays with it.
  await menu(page, "Role").click();
  await page.getByRole("button", { name: "Pin left" }).click();
  await pin("Role").focus();
  await page.keyboard.press("Enter");
  await expect(pin("Role")).toHaveCount(0);
  await expect(menu(page, "Role")).toBeFocused();
});
