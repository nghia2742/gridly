import { expect, test } from "@playwright/test";
import { COL, activeCell, cell, openPlayground } from "./helpers";

test.beforeEach(async ({ page }) => openPlayground(page));

const header = (page: import("@playwright/test").Page, id: string) =>
  page.locator(`th[data-column-id="${id}"]`);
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
  const team = page.getByRole("checkbox", { name: "Team" });
  await expect(team).not.toBeChecked();
  await team.check();
  await expect(header(page, "team")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the last shown column cannot be hidden", async ({ page }) => {
  await menu(page, "Name").click();
  const boxes = page.getByRole("dialog").getByRole("checkbox");
  const count = await boxes.count();
  // Untick every column but the first, with the menu of the first column.
  for (let index = 1; index < count; index++) await boxes.nth(index).uncheck();
  await expect(page.locator("th[data-column-id]")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Hide column" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
});
