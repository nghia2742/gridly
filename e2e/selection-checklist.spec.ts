import { expect, test, type Page } from "@playwright/test";
import { mod, setClipboard } from "./helpers";

// The tasks above the grid of /docs/selection-clipboard (Name, Team, Score).
// They tick for the real action only.
const COL = { name: 0, team: 1, score: 2 } as const;

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/selection-clipboard");
  await expect(cell(page, 0, COL.name)).toBeVisible();
});

const cell = (page: Page, row: number, column: number) =>
  page.locator(`#try-it tbody tr[data-index="${row}"] td`).nth(column);
const task = (page: Page, title: string) =>
  page.locator("#try-it").getByRole("listitem").filter({ hasText: title });

async function selectTwoNames(page: Page) {
  await cell(page, 0, COL.name).click();
  await page.keyboard.press("Shift+ArrowDown");
}

test("the three tasks tick as the reader selects, copies and pastes", async ({ page }) => {
  await expect(page.getByText("0 of 3 done.")).toBeVisible();

  await selectTwoNames(page);
  await expect(task(page, "Select a range")).toContainText("Done:");
  await expect(task(page, "Copy it")).toContainText("To do:");

  await page.keyboard.press(mod("c"));
  await expect(task(page, "Copy it")).toContainText("Done:");
  await expect(task(page, "Paste it elsewhere")).toContainText("To do:");

  await cell(page, 4, COL.name).click();
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 4, COL.name)).toHaveText("Maya Chen");
  await expect(page.getByText("All three done.")).toBeVisible();

  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByText("0 of 3 done.")).toBeVisible();
  await expect(cell(page, 4, COL.name)).toHaveText("Noor Haddad");
});

test("other actions tick nothing", async ({ page }) => {
  // One cell is not a range, so copying it does not count.
  await cell(page, 2, COL.name).click();
  await page.keyboard.press(mod("c"));
  // A paste before any copy, and an edit.
  await setClipboard(page, "Ada");
  await cell(page, 3, COL.name).click();
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 3, COL.name)).toHaveText("Ada");
  await cell(page, 5, COL.team).dblclick();
  await page.locator("#try-it .gridly-editor-input").fill("Data");
  await page.keyboard.press("Enter");
  // The fill handle selects cells too, but is not the task.
  await cell(page, 0, COL.score).click();
  await page.locator("#try-it .gridly-fill-handle").hover();
  await page.mouse.down();
  await cell(page, 2, COL.score).hover();
  await page.mouse.up();
  await expect(cell(page, 2, COL.score)).toHaveText("92");
  await expect(page.getByText("0 of 3 done.")).toBeVisible();
});

test("pasting a copy onto itself changes nothing and ticks nothing", async ({ page }) => {
  await selectTwoNames(page);
  await page.keyboard.press(mod("c"));
  await expect(page.getByText("2 of 3 done.")).toBeVisible();
  await cell(page, 0, COL.name).click();
  await page.keyboard.press(mod("v"));
  await expect(task(page, "Paste it elsewhere")).toContainText("To do:");
  await expect(page.getByText("2 of 3 done.")).toBeVisible();
});
