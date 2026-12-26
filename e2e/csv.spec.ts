import { expect, test } from "@playwright/test";

test("a CSV file with reordered columns imports by header name", async ({ page }) => {
  await page.goto("/docs/csv");
  const csv = "active,Extra,score, NAME ,Role\ntrue,x,7,Ada,Writer\n";
  await page
    .getByLabel("Import CSV file")
    .setInputFiles({ name: "people.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  const rows = page.locator('pre[aria-label="rows.json"]');
  await expect(rows).toContainText('"name": "Ada"');
  await expect(rows).toContainText('"score": 7');
  await expect(rows).toContainText('"active": true');
  await expect(page.getByText("Not imported: Extra")).toBeVisible();
});
