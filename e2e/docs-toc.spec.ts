import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 1440, height: 900 } });

const outline = (page: Page) => page.getByRole("navigation", { name: "On this page" });
const current = (page: Page) => outline(page).locator("[aria-current='location']");
/** Distance in pixels between the marker and the current link, at both ends. */
const markerGap = (page: Page) =>
  outline(page)
    .locator("ul")
    .evaluate((list) => {
      const marker = list.lastElementChild!.getBoundingClientRect();
      const link = list.querySelector("[aria-current='location']")!.getBoundingClientRect();
      return Math.abs(marker.top - link.top) + Math.abs(marker.bottom - link.bottom);
    });
const scrollTo = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);

for (const path of ["/docs", "/docs/accessibility", "/docs/api"]) {
  test(`${path}: every section becomes current on the way down, with the marker beside it`, async ({
    page,
  }) => {
    await page.goto(path);
    const titles = await outline(page).getByRole("link").allTextContents();
    await expect(current(page)).toHaveText(titles[0]!);
    await expect.poll(() => markerGap(page)).toBeLessThan(2);

    const seen = await page.evaluate(async () => {
      const nav = document.querySelector("nav[aria-labelledby='docs-toc-title']")!;
      const found: string[] = [];
      const end = document.documentElement.scrollHeight - window.innerHeight;
      // Smaller steps near the end, where short sections follow each other quickly.
      const fine = end - window.innerHeight;
      for (let top = 0; top < end + 40; top += top < fine - 160 ? 160 : 40) {
        window.scrollTo({ top, behavior: "instant" });
        for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
        const title = nav.querySelector("[aria-current='location']")!.textContent;
        if (found.at(-1) !== title) found.push(title);
      }
      return found;
    });
    expect(seen).toEqual(titles);
    await expect.poll(() => markerGap(page)).toBeLessThan(2);

    // Also after one long jump, which moves no other link.
    await scrollTo(page, 0);
    await expect(current(page)).toHaveText(titles[0]!);
    await expect.poll(() => markerGap(page)).toBeLessThan(2);
  });
}

test.describe("in a tall window", () => {
  test.use({ viewport: { width: 1440, height: 1500 } });

  test("a clicked section that cannot reach the top stays current until the reader scrolls", async ({
    page,
  }) => {
    await page.goto("/docs/accessibility");
    const link = outline(page).getByRole("link", { name: "What is not tested" });
    await link.click();
    await expect(page).toHaveURL(/#what-is-not-tested$/);
    const scrolledToEnd = () =>
      page.evaluate(
        () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2,
      );
    await expect.poll(scrolledToEnd).toBe(true);
    await expect(link).toHaveAttribute("aria-current", "location");

    await page.mouse.move(600, 500);
    await page.mouse.wheel(0, -50);
    await page.mouse.wheel(0, 2_000);
    await expect(current(page)).toHaveText("Good to know");
  });
});

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  test(`a new docs page opens at the very top on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/docs/editing");
    for (const [from, next] of [
      [3_000, "/docs/validation"],
      [600, "/docs/editing"],
      [20, "/docs/validation"],
    ] as const) {
      await scrollTo(page, from);
      await page
        .locator(`a[href="${next}"]`)
        .last()
        .evaluate((link: HTMLElement) => link.click());
      await expect(page).toHaveURL(new RegExp(`${next}$`));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      // It stays there once everything has settled.
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
  });
}
