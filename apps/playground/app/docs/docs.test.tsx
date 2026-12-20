// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type ComponentType } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { DocsNav } from "@/components/docs/docs-nav";
import DocsGettingStartedPage from "./page.js";
import EditingDocsPage from "./editing/page.js";
import SelectionClipboardDocsPage from "./selection-clipboard/page.js";
import SortingFilteringDocsPage from "./sorting-filtering/page.js";
import CustomCellsDocsPage from "./custom-cells/page.js";
import ControlledStateDocsPage from "./controlled-state/page.js";
import CsvDocsPage from "./csv/page.js";
import ThemingDocsPage from "./theming/page.js";
import ApiReferencePage from "./api/page.js";

const route = vi.hoisted(() => ({ pathname: "/docs/editing" }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
}));

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get() {
      return 400;
    },
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get() {
      return 800;
    },
    configurable: true,
  });
});

const docsPages: Array<[string, ComponentType]> = [
  ["Getting started with Gridly", DocsGettingStartedPage],
  ["Editing and validation", EditingDocsPage],
  ["Selection, keyboard and clipboard", SelectionClipboardDocsPage],
  ["Sorting and filtering", SortingFilteringDocsPage],
  ["Custom cells and editors", CustomCellsDocsPage],
  ["Controlled and uncontrolled state", ControlledStateDocsPage],
  ["CSV import and export", CsvDocsPage],
  ["Theming", ThemingDocsPage],
  ["API reference", ApiReferencePage],
];

const knownRoutes = new Set([
  "/",
  "/docs",
  "/docs/editing",
  "/docs/selection-clipboard",
  "/docs/sorting-filtering",
  "/docs/custom-cells",
  "/docs/controlled-state",
  "/docs/csv",
  "/docs/theming",
  "/docs/api",
  "/playground",
  "/demo",
]);

function assertKnownInternalLinks(container: HTMLElement) {
  const links = Array.from(container.querySelectorAll<HTMLAnchorElement>("a[href^='/']"));
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    const path = link.getAttribute("href")?.split("#")[0] ?? "";
    expect(knownRoutes.has(path), `Unknown internal link: ${link.getAttribute("href")}`).toBe(
      true,
    );
  }
}

describe("documentation site", () => {
  afterEach(() => {
    cleanup();
    route.pathname = "/docs/editing";
  });

  it("renders every docs page with a heading, code samples and valid internal links", () => {
    for (const [expectedTitle, Page] of docsPages) {
      const { container } = render(createElement(Page));
      const heading = screen.getByRole("heading", { level: 1 });
      expect(heading.textContent).toBe(expectedTitle);
      expect(container.querySelector("pre code")).not.toBeNull();
      assertKnownInternalLinks(container);
      cleanup();
    }
  });

  it("marks only the most specific primary link as the current page", () => {
    for (const [pathname, expected] of [
      ["/", ["/"]],
      ["/docs", ["/docs"]],
      ["/docs/api", ["/docs/api"]],
      ["/playground", ["/playground", "/playground"]],
    ] as const) {
      route.pathname = pathname;
      const { container } = render(createElement(SiteHeader));
      const current = Array.from(container.querySelectorAll('a[aria-current="page"]'));
      expect(current.map((link) => link.getAttribute("href"))).toEqual(expected);
      cleanup();
    }
  });

  it("documents every theme token with the default shipped in the stylesheet", () => {
    const css = readFileSync(resolve("packages/themes/src/styles.css"), "utf8");
    const defaults = css.slice(css.indexOf(":where(:root) {"), css.indexOf("\n}"));
    const shipped = Array.from(defaults.matchAll(/(--gridly-[\w-]+):\s*([^;]+);/g), (match) => [
      match[1],
      match[2],
    ]);
    expect(shipped.length).toBeGreaterThan(0);

    const { container } = render(createElement(ApiReferencePage));
    const documented = Array.from(container.querySelectorAll("#styling tbody tr"), (row) =>
      Array.from(row.querySelectorAll("td"), (cell) => cell.textContent),
    ).filter(([name]) => name?.startsWith("--gridly-"));
    expect(documented).toEqual(shipped);
  });

  it("provides primary, docs and footer navigation with active docs state", () => {
    const header = render(createElement(SiteHeader));
    assertKnownInternalLinks(header.container);
    const activeHeader = header.container.querySelector('a[aria-current="page"]');
    expect(activeHeader?.getAttribute("href")).toBe("/docs");
    cleanup();

    const docsNav = render(createElement(DocsNav));
    assertKnownInternalLinks(docsNav.container);
    const activeDocs = docsNav.container.querySelector('a[aria-current="page"]');
    expect(activeDocs?.getAttribute("href")).toBe("/docs/editing");
    expect(docsNav.container.textContent).toContain("Controlled state");
    const menu = docsNav.container.querySelector("details");
    expect(menu?.open).toBe(false);
    expect(menu?.querySelector("summary")?.textContent).toContain("Editing & validation");
    cleanup();

    const footer = render(createElement(SiteFooter));
    assertKnownInternalLinks(footer.container);
    expect(footer.container.textContent).toContain("Gridly");
  });
});
