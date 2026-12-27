import { expect, test, type Locator } from "@playwright/test";
import { openPlayground, setting } from "./helpers";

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
  // The 12 people columns, after the one with the row checkboxes.
  await expect(page.locator("th[data-column-id]")).toHaveCount(12);
  await expect(page.getByRole("columnheader")).toHaveCount(13);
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

test("the old wide grid address opens the playground with its columns", async ({ page }) => {
  await page.goto("/playground/wide");
  await expect(page).toHaveURL(/\/playground\?columns=120$/);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-colcount", "121");
  await page.goto("/playground/wide?columns=300");
  await expect(page).toHaveURL(/\/playground\?columns=300$/);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-colcount", "301");
});

test("the column count is a setting that keeps the page and the rows", async ({ page }) => {
  await page.goto("/playground");
  // The tabs of How to play appear once the page has hydrated, so the choice is not lost.
  await expect(page.getByRole("tablist", { name: "How to play" })).toBeVisible();
  await setting(page, "Columns", "300").check();
  const grid = page.getByRole("grid");
  await expect(grid).toHaveAttribute("aria-colcount", "301");
  await expect(grid).toHaveAttribute("aria-rowcount", "10001");
  await expect(page).toHaveURL(/\/playground\?columns=300$/);
  await setting(page, "Columns", "12").check();
  await expect(page.locator("th[data-column-id]")).toHaveCount(12);
});

test("steps of How to play tick from a drag, a fill and an undo", async ({ page }) => {
  await page.goto("/playground");
  const steps = page.getByRole("region", { name: "How to play" });
  await expect(steps.getByRole("status")).toHaveText("0 of 12 done");
  const cell = (row: number, column: number) =>
    page.locator(`tbody tr[data-index="${row}"] td.gridly-cell`).nth(column);
  const drag = async (from: Locator, to: Locator) => {
    await from.hover();
    await page.mouse.down();
    await to.hover();
    await page.mouse.up();
  };

  await drag(cell(0, 2), cell(2, 2));
  await expect(steps.getByRole("status")).toHaveText("1 of 12 done");
  await cell(0, 2).click();
  await drag(page.locator(".gridly-fill-handle"), cell(2, 2));
  await expect(cell(2, 2)).toHaveText("Designer");
  await expect(steps.getByRole("status")).toHaveText("2 of 12 done");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(steps.getByRole("status")).toHaveText("3 of 12 done");
});

for (const width of [1366, 1440]) {
  test(`the settings fit their frame at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPlayground(page);
    const sticking = await page.locator('[role="radiogroup"]').evaluateAll(
      (groups) =>
        groups.filter((group) => {
          const end = group.getBoundingClientRect().right;
          return [...group.children].some(
            (choice) => choice.getBoundingClientRect().right > end + 1,
          );
        }).length,
    );
    expect(sticking).toBe(0);
  });
}

// Fonts differ between machines: the choices have to stay in their frame with wider text too.
test("the settings fit their frame with wider text", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openPlayground(page);
  await page.addStyleTag({ content: '[role="radiogroup"] label { font-size: 1.1rem !important }' });
  const sticking = await page.locator('[role="radiogroup"]').evaluateAll(
    (groups) =>
      groups.filter((group) => {
        const frame = group.getBoundingClientRect();
        return [...group.children].some((choice) => {
          const box = choice.getBoundingClientRect();
          return box.right > frame.right + 1 || box.bottom > frame.bottom + 1;
        });
      }).length,
  );
  expect(sticking).toBe(0);
});
