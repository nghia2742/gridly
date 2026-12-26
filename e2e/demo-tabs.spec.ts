import { expect, test } from "@playwright/test";

// jsdom has no layout, so only a real browser shows that the grid survives being hidden.
test("the demo keeps its rows and scroll position over a look at the code", async ({ page }) => {
  await page.goto("/docs/columns");
  const demo = page.getByRole("tabpanel", { name: "Preview" });
  const rows = demo.locator("tbody tr[data-index]");
  await expect(rows.first()).toBeVisible();
  const scroller = demo.locator(".gridly-grid");
  const position = () => scroller.evaluate((element) => [element.scrollLeft, element.scrollTop]);
  await scroller.evaluate((element) => element.scrollTo(120, 600));
  await expect(demo.locator('tbody tr[data-index="20"]')).toBeVisible();
  const before = await position();

  await page.getByRole("tab", { name: "Code" }).click();
  await expect(page.getByLabel("people.tsx")).toBeVisible();
  await expect(demo).toBeHidden();
  await page.getByRole("tab", { name: "Preview" }).click();

  await expect(demo.locator('tbody tr[data-index="20"]')).toBeVisible();
  expect(await position()).toEqual(before);
});
