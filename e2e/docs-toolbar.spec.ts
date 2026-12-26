import { expect, test } from "@playwright/test";

// The demo on /docs/toolbar: the bar folds up as the grid narrows, and both menus take the app's
// own actions.
test.beforeEach(async ({ page }) => {
  await page.goto("/docs/toolbar");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
});

test("the bar folds up as the grid gets narrow", async ({ page }) => {
  const frame = page.getByTestId("toolbar-frame");
  const bar = frame.getByRole("toolbar");
  await page.getByRole("button", { name: "Phone" }).click();
  await expect(bar).toHaveAttribute("data-level", "3");
  await bar.getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: "Print" }).click();
  await expect(page.getByText("Your Print button was pressed.")).toBeVisible();
  await page.getByRole("button", { name: "Full" }).click();
  await expect(bar.getByRole("button", { name: "Print" })).toBeVisible();
});

test("the right-click menu has the app's item", async ({ page }) => {
  await page.locator('tbody tr[data-index="1"] td').nth(1).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Open order" }).click();
  await expect(page.getByText("Open order: o2")).toBeVisible();
});
