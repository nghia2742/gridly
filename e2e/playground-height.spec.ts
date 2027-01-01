import { expect, test, type Page } from "@playwright/test";

// From 1024px wide the settings start open beside the table, below that closed above it.
test.use({ viewport: { width: 1366, height: 720 } });

const settingsPanel = (page: Page) => page.getByRole("group", { name: "Playground settings" });
const showSettings = (page: Page) => page.getByRole("button", { name: "Settings", exact: true });
const hideSettings = (page: Page) => page.getByRole("button", { name: "Hide settings" });

test("a low wide window starts with the settings beside the table and the rows in view", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/playground?rows=100");
  // The setting from the address applies all the same.
  await expect(page.getByRole("grid", { name: "People" })).toHaveAttribute("aria-rowcount", "101");
  await expect(settingsPanel(page)).toBeVisible();
  await expect(showSettings(page)).toBeHidden();
  const panel = (await settingsPanel(page).boundingBox())!;
  const table = (await page.locator(".gridly-grid").boundingBox())!;
  expect(panel.x + panel.width).toBeLessThan(table.x);
  await expect(page.getByRole("gridcell", { name: "Maya Chen", exact: true })).toBeInViewport();
  // The first cell of each row: a whole row is wider than the table.
  const rows = page.getByRole("row").filter({ has: page.getByRole("gridcell") });
  for (let row = 0; row < 8; row++) {
    await expect(rows.nth(row).getByRole("gridcell").first()).toBeInViewport({ ratio: 1 });
  }
  expect(errors).toEqual([]);
});

for (const [width, open] of [
  [1366, true],
  [1024, true],
  [1023, false],
  [820, false],
] as const) {
  test(`the server's page has the settings ${open ? "open" : "closed"} at ${width}px, so nothing jumps`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 720 },
    });
    const page = await context.newPage();
    await page.goto(`${baseURL}/playground`);
    await expect(page.getByRole("tab", { name: "Features" })).toBeVisible({ visible: open });
    await expect(showSettings(page)).toBeVisible({ visible: !open });
    if (!open) await expect(showSettings(page)).toHaveAttribute("aria-expanded", "false");
    await context.close();
  });
}

test("until a choice is made, the width decides", async ({ page }) => {
  await page.goto("/playground?rows=100");
  await expect(settingsPanel(page)).toBeVisible();
  await page.setViewportSize({ width: 820, height: 720 });
  await expect(settingsPanel(page)).toBeHidden();
  await expect(showSettings(page)).toHaveAttribute("aria-expanded", "false");
});

test("the choice made about the settings survives a resize", async ({ page }) => {
  await page.goto("/playground?rows=100");
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "101");
  await hideSettings(page).click();
  await expect(settingsPanel(page)).toBeHidden();
  await expect(showSettings(page)).toBeFocused();
  await expect(showSettings(page)).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 820, height: 720 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(settingsPanel(page)).toBeHidden();

  await showSettings(page).press("Enter");
  await expect(hideSettings(page)).toBeFocused();
  await page.setViewportSize({ width: 820, height: 720 });
  await expect(settingsPanel(page)).toBeVisible();
  await expect(showSettings(page)).toHaveAttribute("aria-expanded", "true");
});

test("below 1024px the button opens the settings as a sheet under the table and moves the focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 1000 });
  await page.goto("/playground?rows=100");
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "101");
  await showSettings(page).click();
  await expect(hideSettings(page)).toBeFocused();
  await expect(showSettings(page)).toHaveAttribute("aria-expanded", "true");
  // Over the lower half of the window, so the top of the table stays in view.
  await expect
    .poll(async () => (await settingsPanel(page).boundingBox())!.y)
    .toBeGreaterThan((await page.locator(".gridly-grid").boundingBox())!.y + 100);
  await page.keyboard.press("Escape");
  await expect(settingsPanel(page)).toBeHidden();
  await expect(showSettings(page)).toBeFocused();
});

test("Show table brings the table back, with the settings open and closed", async ({ page }) => {
  await page.goto("/playground?rows=100&code=1");
  const code = page.getByLabel("App.tsx");
  await expect(code).toBeVisible();
  await page.getByRole("button", { name: "Show table" }).click();
  await expect(code).toHaveCount(0);
  await page.getByRole("button", { name: "Show code" }).click();
  // With the settings hidden.
  await hideSettings(page).click();
  await page.getByRole("button", { name: "Show table" }).click();
  await expect(code).toHaveCount(0);
  await expect(page.getByRole("grid")).toBeVisible();
});
