import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true, viewport: { width: 430, height: 932 } });

/** The site's pages; the docs ones come from the docs menu. */
async function sitePages(page: Page) {
  await page.goto("/docs");
  const docs = await page
    .locator("aside a[href^='/docs']")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  expect(docs.length).toBeGreaterThan(20);
  return ["/", "/playground", "/themes", "/changelog", ...new Set(docs)];
}

/** Elements that stick out of the window sideways and that no scroll box holds. */
const sticksOut = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const held = (element: Element) => {
      for (let up = element.parentElement; up && up !== document.body; up = up.parentElement) {
        if (getComputedStyle(up).overflowX !== "visible") return true;
      }
      return false;
    };
    return Array.from(document.body.querySelectorAll("*"))
      .filter((element) => {
        const box = element.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return false;
        return (box.right > width + 1 || box.left < -1) && !held(element);
      })
      .map((element) => element.outerHTML.slice(0, 120));
  });

/** Text fields that make Safari on iPhone zoom into the page when they get focus. */
const smallFields = (page: Page) =>
  page.evaluate(() =>
    Array.from(
      document.querySelectorAll("input:not([type=checkbox], [type=radio]), select, textarea"),
    )
      .filter((field) => parseFloat(getComputedStyle(field).fontSize) < 16)
      .map((field) => field.outerHTML.slice(0, 120)),
  );

for (const width of [430, 375, 320]) {
  test(`no page is wider than a ${width} px phone`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 932 });
    for (const path of await sitePages(page)) {
      await page.goto(path);
      expect.soft(await sticksOut(page), path).toEqual([]);
      expect.soft(await smallFields(page), path).toEqual([]);
    }
  });
}

test("the fields a grid opens do not make an iPhone zoom in", async ({ page }) => {
  await page.goto("/docs");
  const score = page.locator("tbody td[role='gridcell']").nth(2);
  await score.tap();
  await score.tap();
  await expect(page.locator(".gridly-editor-input")).toBeVisible();
  expect(await smallFields(page)).toEqual([]);
  await page.keyboard.press("Escape");

  await page.goto("/playground");
  await page.getByRole("button", { name: "Name column options" }).tap();
  await expect(page.locator(".gridly-column-menu .gridly-filter-input").first()).toBeVisible();
  expect(await smallFields(page)).toEqual([]);
  expect(await sticksOut(page)).toEqual([]);
});

test("the playground shows its table on the first screen, with the settings closed", async ({
  page,
}) => {
  await page.goto("/playground");
  const rows = page.getByRole("radiogroup", { name: "Rows", exact: true });
  await expect(rows).toBeHidden();
  const table = (await page.locator(".gridly-grid").boundingBox())!;
  expect(table.y).toBeLessThan(700);

  const settings = page.getByRole("button", { name: "Settings", exact: true });
  await expect(settings).toHaveAttribute("aria-expanded", "false");
  await settings.tap();
  await expect(settings).toHaveAttribute("aria-expanded", "true");
  await expect(rows).toBeVisible();
});

test("the buttons above the table fit a 360 px phone on one line", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/playground");
  const tops = [];
  for (const name of ["Settings", "Show code", /^Open in StackBlitz/]) {
    const button = page.getByRole("button", { name, exact: typeof name === "string" });
    tops.push((await button.boundingBox())!.y);
  }
  expect(new Set(tops).size).toBe(1);
  expect(await sticksOut(page)).toEqual([]);
});

test("Show code takes the place of the table, which comes back with its rows", async ({ page }) => {
  await page.goto("/playground?code=1");
  await expect(page.getByLabel("App.tsx")).toBeVisible();
  await expect(page.getByRole("grid")).toBeHidden();
  await page.getByRole("button", { name: "Show table" }).click();
  await expect(page.getByLabel("App.tsx")).toHaveCount(0);
  await expect(page.locator('tbody tr[data-index="5"]')).toBeVisible();
});
