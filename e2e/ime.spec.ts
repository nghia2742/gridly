import { expect, test, type CDPSession, type Page } from "@playwright/test";
import { COL, cell, openPlayground } from "./helpers";

// IME: Chromium only, and not a real input method. `Input.imeSetComposition` and
// `Input.insertText` make the browser fire the same compositionstart, compositionupdate,
// compositionend and input events a composition does, on the focused element, but no
// operating-system IME, candidate window or language-specific key handling takes
// part. The first key of a composition is sent as the `Process` key (code 229) that
// Chromium reports for one. See docs/agents/testing.md.
test.skip(({ browserName }) => browserName !== "chromium", "IME input is driven through CDP");

test.beforeEach(async ({ page }) => openPlayground(page));

const input = (page: Page) => page.locator(".gridly-editor-input");

async function session(page: Page): Promise<CDPSession> {
  return page.context().newCDPSession(page);
}

/** Records the composition events the focused editor receives. */
async function recordComposition(page: Page) {
  await page.evaluate(() => {
    const log: string[] = [];
    (window as unknown as { imeLog: string[] }).imeLog = log;
    for (const type of ["compositionstart", "compositionupdate", "compositionend"]) {
      document.addEventListener(
        type,
        (event) => log.push(`${type}:${(event as CompositionEvent).data}`),
        true,
      );
    }
  });
}
const composition = (page: Page) =>
  page.evaluate(() => (window as unknown as { imeLog: string[] }).imeLog);

/** The key an IME sends first: `Process`, key code 229. */
const processKey = (cdp: CDPSession) =>
  cdp.send("Input.dispatchKeyEvent", {
    type: "rawKeyDown",
    key: "Process",
    code: "KeyA",
    windowsVirtualKeyCode: 229,
  });

const compose = (cdp: CDPSession, text: string) =>
  cdp.send("Input.imeSetComposition", {
    text,
    selectionStart: text.length,
    selectionEnd: text.length,
  });

/** Confirms the composition the way a candidate window does: the text is committed. */
const confirm = (cdp: CDPSession, text: string) => cdp.send("Input.insertText", { text });

test("typing a letter on the active cell opens the editor and keeps the letter", async ({
  page,
}) => {
  await cell(page, 0, COL.role).click();
  await page.keyboard.press("x");
  await expect(input(page)).toBeFocused();
  await expect(input(page)).toHaveValue("x");
  await page.keyboard.type("yz");
  await page.keyboard.press("Enter");
  await expect(input(page)).toHaveCount(0);
  await expect(cell(page, 0, COL.role)).toHaveText("xyz");
});

test("Vietnamese Telex composition on a cell opens the editor and the composed text stays", async ({
  page,
}) => {
  const cdp = await session(page);
  await cell(page, 0, COL.role).click();
  await recordComposition(page);
  await processKey(cdp);
  await expect(input(page)).toBeFocused();
  for (const step of ["V", "Vi", "Viê", "Việ", "Việt"]) await compose(cdp, step);
  await confirm(cdp, "Việt");
  await expect(input(page)).toHaveValue("Việt");
  const events = await composition(page);
  expect(events[0]).toMatch(/^compositionstart/);
  expect(events.some((event) => event.startsWith("compositionupdate:Việt"))).toBe(true);
  expect(events.at(-1)).toBe("compositionend:Việt");
  // Confirming the composition has not committed the cell.
  await expect(input(page)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(cell(page, 0, COL.role)).toHaveText("Việt");
});

test("Japanese composition: Enter while composing confirms the IME, not the cell", async ({
  page,
}) => {
  const cdp = await session(page);
  await cell(page, 1, COL.role).click();
  await page.keyboard.press("F2");
  await expect(input(page)).toBeFocused();
  await input(page).fill("");
  await compose(cdp, "にほんご");
  // The Enter that confirms is delivered as a keydown inside the composition.
  await page.evaluate(() => {
    const target = document.querySelector<HTMLInputElement>(".gridly-editor-input");
    target?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        keyCode: 229,
        isComposing: true,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(input(page)).toBeVisible();
  await confirm(cdp, "日本語");
  await expect(input(page)).toHaveValue("日本語");
  // After the composition a plain Enter commits the cell.
  await page.keyboard.press("Enter");
  await expect(input(page)).toHaveCount(0);
  await expect(cell(page, 1, COL.role)).toHaveText("日本語");
});

test("Chinese composition on a cell: arrows inside a composition do not move the grid", async ({
  page,
}) => {
  const cdp = await session(page);
  await cell(page, 2, COL.role).click();
  await processKey(cdp);
  await expect(input(page)).toBeFocused();
  await compose(cdp, "zhong");
  await page.evaluate(() => {
    document
      .querySelector(".gridly-editor-input")
      ?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          keyCode: 229,
          isComposing: true,
          bubbles: true,
        }),
      );
  });
  await expect(input(page)).toBeVisible();
  await confirm(cdp, "中");
  await page.keyboard.press("Escape");
  await expect(input(page)).toHaveCount(0);
  await expect(cell(page, 2, COL.role)).not.toHaveText("中");
});

test("an editor opened by typing and left alone does not change the cell", async ({ page }) => {
  await cell(page, 0, COL.role).click();
  const before = await cell(page, 0, COL.role).innerText();
  await page.keyboard.press("x");
  await expect(input(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cell(page, 0, COL.role)).toHaveText(before);
});
