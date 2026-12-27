import { expect, test } from "@playwright/test";

test("a duplicate in a unique column marks both cells until it is undone", async ({ page }) => {
  await page.goto("/docs/validation");
  await page.getByRole("button", { name: "Unique", exact: true }).click();
  const example = page.getByRole("group", { name: "Unique values example" });
  const line = (row: number) => example.locator(`tr[data-index="${row}"] td`).nth(2);
  await line(1).click();
  await page.keyboard.type("L7");
  await page.keyboard.press("Enter");
  await expect(line(0)).toHaveAttribute("aria-invalid", "true");
  await expect(line(1)).toHaveAttribute("aria-invalid", "true");
  await expect(example.getByRole("status").filter({ hasText: "2 errors" })).toBeVisible();
  await example.getByRole("button", { name: "Undo" }).click();
  await expect(line(0)).not.toHaveAttribute("aria-invalid", "true");
  await expect(example.getByRole("status").filter({ hasText: "No errors" })).toBeVisible();
});
