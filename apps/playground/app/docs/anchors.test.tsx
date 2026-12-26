// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createElement, type ComponentType } from "react";
import { docsPages } from "@/components/docs/docs-pages";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs" }));

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 400 });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 800 });
});

afterEach(cleanup);

describe("links to a part of a docs page", () => {
  it("point at an id that exists", async () => {
    const ids = new Map<string, Set<string>>();
    const links: Array<[from: string, href: string]> = [];
    for (const { href } of docsPages) {
      const path = href === "/docs" ? "./page.tsx" : `./${href.slice("/docs/".length)}/page.tsx`;
      const { default: Page } = (await import(path)) as { default: ComponentType };
      const { container } = render(createElement(Page));
      ids.set(href, new Set(Array.from(container.querySelectorAll("[id]"), (node) => node.id)));
      for (const link of container.querySelectorAll("a[href*='#']")) {
        links.push([href, link.getAttribute("href")!]);
      }
      // The outline and the search link to the sections.
      for (const { id } of docsPages.find((page) => page.href === href)!.sections) {
        links.push(["docs-pages.ts", `${href}#${id}`]);
      }
      cleanup();
    }
    const broken = links.filter(([from, href]) => {
      const [path, id] = href.split("#") as [string, string];
      if (path !== "" && !path.startsWith("/docs")) return false;
      return !ids.get(path || from)?.has(id);
    });
    expect(links.length).toBeGreaterThan(20);
    expect(broken).toEqual([]);
  }, 30_000);
});
