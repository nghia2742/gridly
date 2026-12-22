import { expect, test } from "@playwright/test";

test("the sidebar opens the current group, remembers the reader's and fits the window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/editing");
  const nav = page.getByRole("navigation", { name: "Documentation" });
  const forms = nav.getByRole("button", { name: /^Forms/ });
  const link = nav.getByRole("link", { name: "Errors & submit" });
  await expect(nav.getByRole("button", { name: /^Cells/ })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(link).toBeHidden();
  const fits = () =>
    nav.locator(".docs-nav-scroll:visible").evaluate((el) => el.scrollHeight <= el.clientHeight);
  expect(await fits()).toBe(true);

  await forms.click();
  await expect(link).toBeVisible();
  await page.reload();
  await expect(forms).toHaveAttribute("aria-expanded", "true");
});
