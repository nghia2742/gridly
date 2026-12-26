import { expect, test, type Page } from "@playwright/test";
import { mod } from "./helpers";

// The form on /docs/rows: ID, Name, Stock and Price, over three rows.
const NAME = 1;

const rows = (page: Page) =>
  page.getByRole("grid", { name: "Items" }).locator("tbody tr[data-index]");
const names = (page: Page) => rows(page).locator(`td:nth-child(${NAME + 1})`);
const says = (page: Page, text: string | RegExp) =>
  expect(page.locator("#try-it .gridly-toolbar-status")).toHaveText(text);
const button = (page: Page, name: string) =>
  page.locator("#try-it").getByRole("button", { name, exact: true });

test("Discard is one step: Undo brings every change back, Redo drops it again", async ({
  page,
}) => {
  await page.goto("/docs/rows");
  await expect(rows(page)).toHaveCount(3);
  const original = await names(page).allTextContents();

  await rows(page).nth(0).locator("td").nth(NAME).click();
  await page.keyboard.press("F2");
  await page.locator(".gridly-editor-input").fill("Renamed");
  await page.keyboard.press("Enter");
  await button(page, "Add row").click();
  await rows(page).nth(1).locator("td").nth(NAME).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Delete row" }).click();
  await expect(rows(page)).toHaveCount(3);
  const draft = await names(page).allTextContents();
  await says(page, /^1 changed cell · 1 added row · 1 deleted row/);

  await button(page, "Discard").click();
  await expect(names(page)).toHaveText(original);
  await says(page, "No changes");

  await button(page, "Undo").click();
  await expect(names(page)).toHaveText(draft);
  await says(page, /^1 changed cell · 1 added row · 1 deleted row/);

  await button(page, "Redo").click();
  await expect(names(page)).toHaveText(original);
  await says(page, "No changes");

  // Ctrl+Z, with the focus still on the toolbar.
  await button(page, "Undo").click();
  await button(page, "Discard").click();
  await expect(button(page, "Save")).toBeFocused();
  await page.keyboard.press(mod("z"));
  await expect(names(page)).toHaveText(draft);
});
