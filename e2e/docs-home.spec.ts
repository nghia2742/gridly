import { expect, test, type Page } from "@playwright/test";

// The first grid of /docs: Name, Team, Score. Its tasks tick for the real gesture only.
const score = (page: Page, row: number) =>
  page.locator(`[role="row"][aria-rowindex="${row + 1}"] [role="gridcell"]`).nth(2);

const task = (page: Page, title: string) => page.getByRole("listitem").filter({ hasText: title });

test("the four tasks tick as the reader edits, fills, pastes and undoes", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs");
  await expect(page.getByText("0 of 4 done.")).toBeVisible();

  await score(page, 1).dblclick();
  await page.locator("[data-gridly-editor] input").fill("50");
  await page.keyboard.press("Enter");
  await expect(score(page, 1)).toHaveText("50");
  await expect(task(page, "Change a score")).toContainText("Done:");
  await expect(page.getByText("1 of 4 done.")).toBeVisible();

  await score(page, 1).click();
  await page.locator(".gridly-fill-handle").hover();
  await page.mouse.down();
  await score(page, 3).hover();
  await page.mouse.up();
  await expect(score(page, 3)).toHaveText("50");
  await expect(task(page, "Drag to fill")).toContainText("Done:");
  await expect(page.getByText("2 of 4 done.")).toBeVisible();

  // The button leaves the focus on the first score, ready for the paste.
  await page.getByRole("button", { name: "Copy three scores" }).click();
  await expect(page.getByText("Copied. Now paste into the grid.")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(score(page, 1)).toHaveText("71");
  await expect(score(page, 3)).toHaveText("90");
  await expect(task(page, "Paste from a spreadsheet")).toContainText("Done:");
  await expect(task(page, "Take it back")).toContainText("To do:");

  await page.keyboard.press("ControlOrMeta+z");
  await expect(score(page, 3)).toHaveText("50");
  await expect(page.getByText("All four done.")).toBeVisible();
});
