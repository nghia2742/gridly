import { expect, test } from "@playwright/test";

// The name of the TSX grammar, which only Shiki's own files hold.
const GRAMMAR = "source.tsx";

for (const path of ["/docs", "/docs/validation", "/playground"]) {
  test(`${path} starts without Shiki in its JavaScript`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    const scripts = Array.from(html.matchAll(/<script[^>]+src="([^"]+\.js[^"]*)"/g), (m) => m[1]!);
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      expect(await (await request.get(script)).text(), script).not.toContain(GRAMMAR);
    }
  });
}

test("a sample made in the browser is coloured once Shiki has loaded", async ({ page }) => {
  await page.goto("/docs/csv");
  await page.getByRole("button", { name: "Export source rows as CSV" }).click();
  await expect(page.locator('pre[aria-label="export.csv"] code span[style]').first()).toBeVisible();
});
