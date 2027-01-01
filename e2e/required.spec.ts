import { expect, test } from "@playwright/test";

test("a column that must be filled in has a * and refuses an empty cell", async ({ page }) => {
  await page.goto("/docs/validation");
  await page.getByRole("button", { name: "Required", exact: true }).click();
  const example = page.getByRole("group", { name: "Required columns example" });
  const header = (id: string) => example.locator(`th[data-column-id="${id}"]`);
  await expect(header("name").getByText("*")).toBeVisible();
  await expect(header("name")).toHaveAttribute("aria-required", "true");
  await expect(header("age").getByText("*")).toHaveCount(0);

  const cell = (column: number) => example.locator('tr[data-index="0"] td').nth(column);
  await cell(2).click();
  await page.keyboard.press("Delete");
  await expect(cell(2)).toHaveText("");
  await expect(cell(2)).not.toHaveAttribute("aria-invalid", "true");
  await cell(0).click();
  await page.keyboard.press("Delete");
  await expect(cell(0)).toHaveAttribute("aria-invalid", "true");
  await expect(example.getByText("Row 1, Name: Required")).toBeVisible();
});
