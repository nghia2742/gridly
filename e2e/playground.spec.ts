import { expect, test } from "@playwright/test";

test("the playground route renders the grid a consumer would build", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/playground");
  await expect(page.getByRole("heading", { level: 1, name: "Playground" })).toBeVisible();
  const grid = page.getByRole("grid");
  await expect(grid).toBeVisible();
  await expect(grid).toHaveAttribute("aria-rowcount", "10001");
  await expect(page.getByRole("columnheader")).toHaveCount(12);
  expect(errors).toEqual([]);
});

test("only the visible rows of the 10,000 are in the DOM", async ({ page }) => {
  await page.goto("/playground");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
  // Viewport rows plus the overscan above and below (5 each), with a little slack.
  const viewportRows = await page.evaluate(() =>
    Math.ceil((document.querySelector(".gridly-grid") as HTMLElement).clientHeight / 35),
  );
  expect(await page.locator("tbody tr[data-index]").count()).toBeLessThanOrEqual(viewportRows + 12);
});

test("scrolling brings later rows into the DOM", async ({ page }) => {
  await page.goto("/playground");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
  await page.locator(".gridly-grid").evaluate((el) => (el.scrollTop = 35 * 5_000));
  await expect(page.locator('tbody tr[data-index="5000"]')).toBeVisible();
});

test("the docs home and the playground link to each other", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: /playground/i })
    .first()
    .click();
  // Navigation from the docs home is slow on a loaded machine in Firefox.
  await expect(page).toHaveURL(/\/playground$/, { timeout: 15_000 });
});
