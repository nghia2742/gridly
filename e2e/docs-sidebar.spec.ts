import { expect, test } from "@playwright/test";

test("the sidebar lists every page and stays as tall as the window to the end", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/editing");
  const nav = page.getByRole("navigation", { name: "Documentation" });
  await expect(nav.getByRole("link", { name: "Forms and errors" })).toBeAttached();
  await expect(nav.getByRole("button")).toHaveCount(0);
  const column = page.locator(".docs-aside");
  // The end of the page must not push the menu up: the footer is inside the text column.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(async () => Math.round((await column.boundingBox())!.y)).toBeCloseTo(0);
  // Firefox measures 900.000008.
  expect((await column.boundingBox())!.height).toBeCloseTo(900);
});

test("an old address of a merged page leads to the new one, anchor and all", async ({ page }) => {
  for (const [from, to] of [
    ["/docs/choice-editors#keys", "/docs/cell-types#keys"],
    ["/docs/async-validation#stale-results", "/docs/validation#stale-results"],
    ["/docs/form-errors-submit#go-to-a-cell", "/docs/forms#go-to-a-cell"],
  ] as const) {
    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`${to}$`));
    await expect(page.locator(`[id="${to.split("#")[1]}"]`)).toBeAttached();
  }
});
