import { expect, test, type Page } from "@playwright/test";

/** The bars of one action, in the order 0.3.0, the new version, AG Grid. */
const values = (page: Page, op: string) => page.locator(`li[data-op="${op}"] [data-value]`);
const bar = (page: Page, op: string) => page.locator(`li[data-op="${op}"] [data-bar]`).first();
const width = async (page: Page, op: string) => (await bar(page, op).boundingBox())!.width;

test("switching the number of rows changes the times", async ({ page }) => {
  await page.goto("/docs/performance");
  await expect(page.getByRole("radio", { name: "1,000,000" })).toBeChecked();
  const million = await values(page, "sortText").allTextContents();
  await page.getByRole("radio", { name: "10,000", exact: true }).check();
  await expect(page.getByRole("radio", { name: "10,000" })).toBeChecked();
  await expect(values(page, "sortText")).not.toHaveText(million);
});

test.describe("in motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the button runs every bar at real speed, and again on a second press", async ({ page }) => {
    await page.goto("/docs/performance");
    const full = await width(page, "sortText");
    const final = await values(page, "sortText").first().textContent();
    const button = page.getByRole("button", { name: "Watch it in real time", exact: true });
    await button.click();
    await expect(page.locator("#before-and-after").getByRole("status")).toHaveText(
      "Running in real time…",
    );
    // Version 0.3.0 takes seconds to sort a million rows, so it is still on its way.
    expect(await width(page, "sortText")).toBeLessThan(full);
    await page.waitForTimeout(1500);
    const later = await width(page, "sortText");
    await button.click();
    await expect.poll(() => width(page, "sortText")).toBeLessThan(later);
    await expect(page.locator("#before-and-after").getByRole("status")).toHaveText(
      "That was the real speed.",
      {
        timeout: 30_000,
      },
    );
    await expect(values(page, "sortText").first()).toHaveText(final!);
    expect(await width(page, "sortText")).toBeCloseTo(full, 0);
  });

  test("a row runs on its own, also from the keyboard", async ({ page }) => {
    await page.goto("/docs/performance");
    const other = await width(page, "mount");
    const full = await width(page, "sortText");
    await page.getByRole("button", { name: "Sort by text: watch it in real time" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => width(page, "sortText")).toBeLessThan(full);
    expect(await width(page, "mount")).toBeCloseTo(other, 0);
  });
});

test("with reduced motion the bars stay and only the times count", async ({ page }) => {
  await page.goto("/docs/performance");
  const full = await width(page, "sortText");
  const final = await values(page, "sortText").first().textContent();
  await page.getByRole("button", { name: "Watch it in real time", exact: true }).click();
  await expect(values(page, "sortText").first()).not.toHaveText(final!);
  expect(await width(page, "sortText")).toBeCloseTo(full, 0);
});

test("the page fits a 360 px phone, light and dark", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/docs/performance");
    for (const rows of ["10,000", "100,000", "1,000,000"]) {
      await page.getByRole("radio", { name: rows, exact: true }).check();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${rows} rows, ${colorScheme}`,
      ).toBeLessThanOrEqual(360);
    }
  }
});

// BUG-027
test.fail("the download bars stand on one line, also in a narrow window", async ({ page }) => {
  for (const width of [768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/docs/performance");
    const ends = await page
      .locator("section", { has: page.getByRole("heading", { name: "A smaller download" }) })
      .locator("li > span[aria-hidden]")
      .evaluateAll((bars) => bars.map((bar) => Math.round(bar.getBoundingClientRect().bottom)));
    expect(ends).toHaveLength(3);
    expect(new Set(ends).size, `${width} px: ${ends.join(", ")}`).toBe(1);
  }
});
