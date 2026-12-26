import { expect, type Locator, type Page } from "@playwright/test";

/** Display order of the playground's text columns. */
export const COL = {
  name: 0,
  email: 1,
  role: 2,
  team: 3,
  location: 4,
  score: 6,
  salary: 7,
} as const;

export const mod = (key: string) => `ControlOrMeta+${key}`;

/** Opens the playground and waits until the grid has rows. */
export async function openPlayground(page: Page): Promise<void> {
  await page.goto("/playground");
  await expect(page.locator("tbody tr[data-index]").first()).toBeVisible();
}

/** A data cell by displayed row and column position, not counting a row's checkbox. */
export const cell = (page: Page, row: number, column: number): Locator =>
  page.locator(`tbody tr[data-index="${row}"] td.gridly-cell`).nth(column);

export const activeCell = (page: Page): Locator => page.locator("td.gridly-cell-active");

/** Opens the editor of a cell with F2, types, and commits with Enter. */
export async function editCell(page: Page, row: number, column: number, text: string) {
  await cell(page, row, column).click();
  await page.keyboard.press("F2");
  const input = page.locator(".gridly-editor-input");
  await expect(input).toBeVisible();
  await input.fill(text);
  await input.press("Enter");
  await expect(input).toHaveCount(0);
}

/** Puts text on the real clipboard, as another application would. */
export async function setClipboard(page: Page, text: string): Promise<void> {
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
}

export const readClipboard = (page: Page): Promise<string> =>
  page.evaluate(() => navigator.clipboard.readText());

/** One value of a playground setting, in the tab that is open. */
export const setting = (page: Page, name: string, value: string) =>
  page
    .getByRole("radiogroup", { name, exact: true })
    .getByRole("radio", { name: value, exact: true });

/**
 * Fires a paste event with `text` at the focused element, as the browser does for Ctrl+V. Needs no
 * clipboard permission, so it works in every browser.
 */
export async function pasteEvent(page: Page, text: string): Promise<boolean> {
  return page.evaluate((value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    const event = new ClipboardEvent("paste", {
      clipboardData: data,
      bubbles: true,
      cancelable: true,
    });
    // Firefox can drop the `clipboardData` init option on a synthetic event, which
    // leaves getData() empty. Attach the DataTransfer explicitly in that case.
    if (event.clipboardData?.getData("text/plain") !== value) {
      Object.defineProperty(event, "clipboardData", { value: data });
    }
    (document.activeElement ?? document.body).dispatchEvent(event);
    return event.defaultPrevented;
  }, text);
}
