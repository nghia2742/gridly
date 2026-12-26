import { expect, test } from "@playwright/test";

test("ticks a range of rows, deletes them and takes them back", async ({ page }) => {
  await page.goto("/docs/row-selection");
  const grid = page.getByRole("grid", { name: "Orders" });
  const rows = grid.locator("tbody tr[data-index]");
  await expect(rows).toHaveCount(6);
  const box = (row: number) =>
    grid.getByRole("checkbox", { name: `Select row ${row}`, exact: true });
  const totals = grid.locator("tfoot");
  await expect(totals).toContainText("$909.75");
  await expect(box(1)).toBeChecked();
  await expect(page.getByText("1 row selected")).toBeVisible();

  await box(1).click();
  await box(2).click();
  await box(4).click({ modifiers: ["Shift"] });
  await expect(page.getByText("3 rows selected")).toBeVisible();
  await expect(box(3)).toBeChecked();

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(rows).toHaveCount(3);
  await expect(totals).toContainText("$525.00");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(rows).toHaveCount(6);
  await expect(totals).toContainText("$909.75");
});

test("Shift+Space selects the row of the active cell", async ({ page }) => {
  await page.goto("/docs/row-selection");
  const grid = page.getByRole("grid", { name: "Orders" });
  await grid.locator('tbody tr[data-index="2"] td').nth(1).click();
  await page.keyboard.press("Shift+Space");
  await expect(grid.getByRole("checkbox", { name: "Select row 3", exact: true })).toBeChecked();
  await grid.getByRole("checkbox", { name: "Select all rows" }).click();
  await expect(page.getByText("6 rows selected")).toBeVisible();
});
