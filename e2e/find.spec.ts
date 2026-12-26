import { expect, test, type Page } from "@playwright/test";
import { mod } from "./helpers";

// Find and replace on /docs/sorting-filtering, where Status is a select.
const at = (page: Page, row: number, column: number) =>
  page
    .getByRole("grid", { name: "Orders to filter" })
    .locator(`tbody tr[data-index="${row}"] td`)
    .nth(column);

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/sorting-filtering");
  await expect(at(page, 0, 0)).toBeVisible();
  await at(page, 0, 0).click();
  await page.keyboard.press(mod("f"));
});

test("moves through the matches and gives the focus back", async ({ page }) => {
  const bar = page.getByRole("search", { name: "Find in grid" });
  const find = bar.getByRole("textbox", { name: "Find", exact: true });
  await expect(find).toBeFocused();
  await find.fill("open");
  await expect(page.locator("td.gridly-cell-match")).toHaveCount(3);
  await find.press("Enter");
  await expect(bar.getByRole("status")).toHaveText(/ of 3$/);
  await find.press("Shift+Enter");
  await expect(find).toBeFocused();
  await find.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(page.locator("td.gridly-cell-active")).toBeFocused();
});

test("replaces every match as one undo step", async ({ page }) => {
  const bar = page.getByRole("search", { name: "Find in grid" });
  await bar.getByRole("textbox", { name: "Find", exact: true }).fill("open");
  await bar.getByRole("textbox", { name: "Replace with" }).fill("paid");
  await bar.getByRole("button", { name: "Replace all" }).click();
  await expect(bar.getByRole("status")).toHaveText("3 cells replaced");
  await expect(at(page, 0, 1)).toHaveText("Paid");
  await expect(at(page, 5, 1)).toHaveText("Paid");
  await bar.getByRole("button", { name: "Close find" }).click();
  await page.keyboard.press(mod("z"));
  await expect(at(page, 0, 1)).toHaveText("Open");
  await expect(at(page, 5, 1)).toHaveText("Open");
  await expect(at(page, 1, 1)).toHaveText("Paid");
});
