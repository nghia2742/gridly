import { expect, test } from "@playwright/test";

// Reads the HTML the server sends, without opening the pages.
test("every link inside the site has a target", async ({ request, baseURL }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => new URL(url!).pathname,
  );
  expect(pages.length).toBeGreaterThan(20);

  const html = new Map<string, string | null>();
  const load = async (path: string) => {
    if (!html.has(path)) {
      const response = await request.get(path);
      html.set(path, response.ok() ? await response.text() : null);
    }
    return html.get(path) ?? null;
  };

  const dead = new Set<string>();
  for (const page of pages) {
    const source = await load(page);
    if (source === null) dead.add(page);
    for (const [, href] of (source ?? "").matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
      const url = new URL(href!.replaceAll("&amp;", "&"), new URL(page, baseURL));
      if (url.origin !== new URL(baseURL!).origin) continue;
      const target = await load(url.pathname);
      const id = decodeURIComponent(url.hash.slice(1));
      if (target === null || (id !== "" && !target.includes(`id="${id}"`))) {
        dead.add(`${page} links to ${url.pathname}${url.hash}`);
      }
    }
  }
  expect([...dead]).toEqual([]);
});
