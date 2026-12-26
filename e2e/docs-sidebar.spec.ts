import { expect, test } from "@playwright/test";

test("the sidebar opens the current group, remembers the reader's and fits the window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/editing");
  const nav = page.getByRole("navigation", { name: "Documentation" });
  const save = nav.getByRole("button", { name: /^Validate and save/ });
  const link = nav.getByRole("link", { name: "Forms and errors" });
  await expect(nav.getByRole("button", { name: /^Edit/ })).toHaveAttribute("aria-expanded", "true");
  await expect(link).toBeHidden();
  const fits = () =>
    nav.locator(".docs-nav-scroll:visible").evaluate((el) => el.scrollHeight <= el.clientHeight);
  expect(await fits()).toBe(true);

  await save.click();
  await expect(link).toBeVisible();
  await page.reload();
  await expect(save).toHaveAttribute("aria-expanded", "true");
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
