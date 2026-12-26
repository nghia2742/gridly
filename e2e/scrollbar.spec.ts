import { expect, test } from "@playwright/test";

// Playwright hides scrollbars; dragging one needs it to be there. Chromium only: the option is
// one of its command line.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });
test.skip(({ browserName }) => browserName !== "chromium", "needs a scrollbar to drag");
test.describe.configure({ timeout: 180_000 });

for (const rows of [100_000, 1_000_000]) {
  test(`dragging the scrollbar of ${rows} rows keeps it under the pointer`, async ({ page }) => {
    test.fail(rows === 1_000_000, "BUG-018 in docs/qa/findings.md");
    await page.goto(`/playground?rows=${rows}&inspector=0`);
    await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", String(rows + 1), {
      timeout: 120_000,
    });
    const grid = page.locator(".gridly-grid");
    await grid.scrollIntoViewIfNeeded();
    const bar = await grid.evaluate((element) => {
      const { left, top } = element.getBoundingClientRect();
      const x = left + element.clientLeft + element.clientWidth;
      return {
        width: (element as HTMLElement).offsetWidth - element.clientWidth,
        x,
        top,
        height: element.clientHeight,
      };
    });
    expect(bar.width).toBeGreaterThan(5);
    const x = bar.x + 7;
    const from = bar.top + 20;
    await page.mouse.move(x, from);
    await page.mouse.down();
    for (let step = 1; step <= 30; step += 1) {
      await page.mouse.move(x, from + (bar.height * 0.6 * step) / 30);
      await page.waitForTimeout(20);
    }
    // The thumb and its track are a little shorter than the grid, so this is more than 60%.
    await expect
      .poll(() => grid.evaluate((e) => (100 * e.scrollTop) / (e.scrollHeight - e.clientHeight)))
      .toBeGreaterThan(60);
    await page.mouse.up();
  });
}
