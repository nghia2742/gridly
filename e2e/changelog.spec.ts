import { expect, test } from "@playwright/test";

test("the footer opens the changelog, and a version link lands on that version", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link", { name: "Changelog" })
    .click();
  await expect(page).toHaveURL(/\/changelog$/);
  await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();

  await page.getByRole("link", { name: "0.1.0", exact: true }).click();
  await expect(page).toHaveURL(/\/changelog#v0\.1\.0$/);
  await expect(page.getByRole("heading", { level: 2, name: "0.1.0" })).toBeInViewport();
});

test("the text stays in the middle of a wide window", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto("/changelog");
  const box = (await page.getByRole("article").boundingBox())!;
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(Math.abs(box.x - (width - box.x - box.width))).toBeLessThan(2);
});
