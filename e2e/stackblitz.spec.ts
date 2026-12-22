import { expect, test } from "@playwright/test";

test("Open in StackBlitz posts the current setup as a project", async ({ page, context }) => {
  let posted = "";
  // stackblitz.com is never reached: the request is answered here.
  await context.route("https://stackblitz.com/**", async (route) => {
    posted = route.request().postData() ?? "";
    await route.fulfill({ contentType: "text/html", body: "<title>Stub</title>" });
  });
  await page.goto("/playground?rows=100");
  // Settings are read from the address after hydration.
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "101");
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Open in StackBlitz" }).click();
  await expect(await popup).toHaveURL("https://stackblitz.com/run?file=src%2FApp.tsx");

  const fields = new URLSearchParams(posted);
  expect(fields.get("project[template]")).toBe("node");
  expect(fields.get("project[files][package.json]")).toContain('"@niano/gridly"');
  expect(fields.get("project[files][src/App.tsx]")).toContain("createPeople(100)");
});
