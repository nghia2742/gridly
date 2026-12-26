import { expect, test, type Page } from "@playwright/test";
import { cell } from "./helpers";

// The demo on /docs/server-data: 20,000 orders on a pretend server in the page. Rows that are not
// loaded are placeholders without `data-index`.
const CUSTOMER = 1;

const grid = (page: Page) => page.getByRole("grid", { name: "Orders on a server" });
const state = (page: Page) => page.getByTestId("server-state");
const bar = (page: Page) => page.locator(".gridly-form-summary");
const row = (page: Page, order: number) =>
  grid(page)
    .locator("tbody tr[data-index]")
    .filter({ has: page.locator("td:first-child", { hasText: new RegExp(`^${order}$`) }) });
const customer = (page: Page, order: number) => row(page, order).locator("td").nth(CUSTOMER);

/** Scrolls so that the order is near the top, in the first sort of the demo. */
const scrollTo = (page: Page, order: number) =>
  page.locator(".demo-grid").evaluate((element, order) => {
    const rowHeight = element.querySelector("tbody tr[data-index]")!.getBoundingClientRect().height;
    element.scrollTop = (order - 3) * rowHeight;
  }, order);

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/server-data");
  await expect(cell(page, 0, 0)).toHaveText("1");
  await expect(state(page)).toHaveText("20,000 orders, 100 loaded");
});

test("scrolls far, edits, sorts, comes back and submits", async ({ page }) => {
  await scrollTo(page, 12_000);
  await expect(customer(page, 12_000)).toBeVisible();
  await customer(page, 12_000).click();
  await page.keyboard.press("F2");
  await page.locator(".gridly-editor-input").fill("Ada Park");
  await page.keyboard.press("Enter");
  await expect(bar(page)).toContainText("1 changed cell");

  // Another sort loads other rows. The edit is still in the draft.
  await grid(page).getByRole("button", { name: "Order", exact: true }).click();
  await grid(page).getByRole("button", { name: "Order", exact: true }).click();
  await expect(cell(page, 0, 0)).toHaveText("20000");
  await expect(bar(page)).toContainText("1 changed cell");
  // Descending: order 12,000 is the 8,001st.
  await scrollTo(page, 8_001);
  await expect(customer(page, 12_000)).toHaveText("Ada Park");

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(state(page)).toContainText("The server saved order 12000");
  await expect(bar(page)).toContainText("No changes");
  // Loaded again from the server.
  await expect(customer(page, 12_000)).toHaveText("Ada Park");
  await expect(customer(page, 12_000)).not.toHaveClass(/gridly-cell-changed/);
});

test("a failed request can be tried again, and a failed save keeps the draft", async ({ page }) => {
  await cell(page, 0, CUSTOMER).click();
  await page.keyboard.press("F2");
  await page.locator(".gridly-editor-input").fill("Ada Park");
  await page.keyboard.press("Enter");

  const fail = page.getByRole("button", { name: "Make requests fail" });
  await fail.click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(bar(page)).toContainText("Could not save");
  await expect(bar(page)).toContainText("1 changed cell");

  await scrollTo(page, 5_000);
  await expect(page.getByText("Some rows could not be loaded")).toBeVisible();
  await expect(customer(page, 5_000)).toHaveCount(0);
  await fail.click();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(customer(page, 5_000)).toBeVisible();
  await expect(page.getByText("Some rows could not be loaded")).toHaveCount(0);
});
