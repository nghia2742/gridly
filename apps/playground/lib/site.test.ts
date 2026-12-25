import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { sitePaths, siteUrl } from "./site";

describe("sitemap", () => {
  it("lists every page of the site once", () => {
    const pages = readdirSync(join(process.cwd(), "apps/playground/app"), {
      recursive: true,
      encoding: "utf8",
    })
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => /(^|\/)page\.tsx$/.test(file))
      .map((file) => (file === "page.tsx" ? "/" : `/${dirname(file)}`));

    expect([...sitePaths].sort()).toEqual(pages.sort());
  });

  it("gives full production addresses, and robots.txt points to it", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`${siteUrl}/`);
    expect(urls).toContain(`${siteUrl}/docs/bulk-edit`);
    expect(robots().sitemap).toBe(`${siteUrl}/sitemap.xml`);
  });
});
