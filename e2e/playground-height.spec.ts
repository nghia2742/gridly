import { expect, test } from "@playwright/test";

// In a low window the settings start closed, so more rows are on the first screen.
test.use({ viewport: { width: 1366, height: 720 } });

test("a low window starts with the settings closed and the rows in view", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/playground?rows=100");
  const settings = page.locator("details").filter({ hasText: "Settings" });
  await expect(settings).not.toHaveAttribute("open");
  // The setting from the address applies all the same.
  await expect(page.getByRole("grid", { name: "People" })).toHaveAttribute("aria-rowcount", "101");
  await expect(page.getByRole("gridcell", { name: "Maya Chen", exact: true })).toBeInViewport();
  // The first cell of each row: a whole row is wider than the table.
  const rows = page.getByRole("row").filter({ has: page.getByRole("gridcell") });
  for (let row = 0; row < 8; row++) {
    await expect(rows.nth(row).getByRole("gridcell").first()).toBeInViewport({ ratio: 1 });
  }
  expect(errors).toEqual([]);
});

test("the server's page hides the settings in a low window, so nothing jumps", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1366, height: 720 },
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}/playground`);
  await expect(page.getByRole("tab", { name: "Features" })).toBeHidden();
  await page.setViewportSize({ width: 1366, height: 800 });
  await expect(page.getByRole("tab", { name: "Features" })).toBeVisible();
  await context.close();
});

test("the choice made about the settings survives a resize", async ({ page }) => {
  await page.goto("/playground?rows=100");
  const settings = page.locator("details").filter({ hasText: "Settings" });
  await expect(settings).not.toHaveAttribute("open");
  await settings.locator("summary").click();
  await expect(settings).toHaveAttribute("open");
  await page.setViewportSize({ width: 1366, height: 600 });
  await expect(settings).toHaveAttribute("open");
});

test("a later resize does not close the settings", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/playground?rows=100");
  const settings = page.locator("details").filter({ hasText: "Settings" });
  // The server's page is open too. The rows of the address say that the page has settled.
  await expect(page.getByRole("grid", { name: "People" })).toHaveAttribute("aria-rowcount", "101");
  await expect(settings).toHaveAttribute("open");
  await page.setViewportSize({ width: 1366, height: 720 });
  await expect(settings).toHaveAttribute("open");
});
