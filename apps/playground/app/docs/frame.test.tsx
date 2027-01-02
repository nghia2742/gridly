// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createElement, type ComponentType } from "react";
import { docsPages } from "@/components/docs/docs-pages";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs" }));

/** Pages with their own form: the reference pages and the two tutorials of "Start". */
const OTHER_FORMS = [
  "/docs",
  "/docs/bulk-edit",
  "/docs/keyboard",
  "/docs/api",
  "/docs/performance",
  "/docs/compare",
  // A picker of types in place of one demo: cell-types.test.tsx checks it.
  "/docs/cell-types",
  // Starts with the messy range itself, and ends with the code.
  "/docs/paste-from-excel",
];

const framed = docsPages.map((page) => page.href).filter((href) => !OTHER_FORMS.includes(href));

beforeAll(() => {
  // jsdom has no layout; give the virtualizer a size so rows render.
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 400 });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 800 });
});

afterEach(cleanup);

describe("the frame of a feature page", () => {
  it("covers every feature page", () => {
    expect(framed).toHaveLength(22);
  });

  it.each(framed)(
    "%s has a lead, a demo with its code, and the sections in order",
    async (href) => {
      const name = href.replace("/docs/", "");
      const { default: Page } = (await import(`./${name}/page.tsx`)) as { default: ComponentType };
      const { container } = render(createElement(Page));

      const lead = container.querySelector("header > h1 + p");
      expect(lead?.textContent?.length).toBeGreaterThan(20);

      // The demo comes before the first section, with both of its tabs.
      const demo = container.querySelector("#try-it")!;
      const tabs = Array.from(demo.querySelectorAll("[role='tab']"), (tab) => tab.textContent);
      expect(tabs).toEqual(["Preview", "Code"]);
      const headings = Array.from(container.querySelectorAll("h2"));
      expect(demo.compareDocumentPosition(headings[0]!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      // And it is the only one: no demo and code in sections of their own.
      expect(container.querySelectorAll("[role='tablist']")).toHaveLength(1);

      // One line on what to try: two sentences at most.
      const hint = demo.querySelector(":scope > p")!.textContent!;
      expect(hint.match(/[.?!](\s|$)/g)!.length, hint).toBeLessThanOrEqual(2);

      const titles = headings.map((heading) => heading.textContent);
      expect(titles[0]).toBe("How to use it");
      expect(titles.slice(-2)).toEqual(["Options", "Good to know"]);
      expect(titles).not.toContain("Try it");

      const howTo = container.querySelector("#how-to-use-it ol")!;
      expect(howTo.children.length).toBeLessThanOrEqual(3);
      expect(container.querySelectorAll("#options table")).toHaveLength(1);
      expect(container.querySelectorAll("#good-to-know > details").length).toBeGreaterThan(0);
      expect(container.querySelector("#good-to-know > details[open]")).toBeNull();

      const ids = Array.from(container.querySelectorAll("[id]"), (element) => element.id);
      expect(ids.filter((id, at) => ids.indexOf(id) !== at)).toEqual([]);
    },
  );
});
