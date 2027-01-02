// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type ComponentType } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CodeBlock } from "@/components/docs/code-block";
import { DocsFooter } from "@/components/docs/docs-footer";
import { DocsNav } from "@/components/docs/docs-nav";
import { DocsPager } from "@/components/docs/docs-pager";
import { docsGroups, docsPages as docsEntries, searchDocs } from "@/components/docs/docs-pages";
import { DocsSearch } from "@/components/docs/docs-search";
import { DocsToc } from "@/components/docs/docs-toc";
import DocsGettingStartedPage from "./page.js";
import EditingDocsPage from "./editing/page.js";
import PasteFromExcelDocsPage from "./paste-from-excel/page.js";
import SelectionClipboardDocsPage from "./selection-clipboard/page.js";
import FillUndoDocsPage from "./fill-undo/page.js";
import ColumnsDocsPage from "./columns/page.js";
import KeyboardDocsPage from "./keyboard/page.js";
import SortingFilteringDocsPage from "./sorting-filtering/page.js";
import CustomCellsDocsPage from "./custom-cells/page.js";
import ControlledStateDocsPage from "./controlled-state/page.js";
import RowsDocsPage from "./rows/page.js";
import RowSelectionDocsPage from "./row-selection/page.js";
import PaginationDocsPage from "./pagination/page.js";
import TranslationDocsPage from "./translation/page.js";
import CsvDocsPage from "./csv/page.js";
import FindDocsPage from "./find/page.js";
import TotalsDocsPage from "./totals/page.js";
import ThemingDocsPage from "./theming/page.js";
import ApiReferencePage from "./api/page.js";
import BulkEditDocsPage from "./bulk-edit/page.js";
import FormsDocsPage from "./forms/page.js";
import SavingDocsPage from "./saving/page.js";
import ServerDataDocsPage from "./server-data/page.js";
import ValidationDocsPage from "./validation/page.js";
import CompareDocsPage from "./compare/page.js";
import ToolbarDocsPage from "./toolbar/page.js";
import SizingDocsPage from "./sizing/page.js";
import AccessibilityDocsPage from "./accessibility/page.js";
import CellTypesDocsPage from "./cell-types/page.js";
import PerformanceDocsPage from "./performance/page.js";
import { headlineEdit } from "@/components/docs/performance-data";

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

const docsPages: Array<[string, string, ComponentType]> = [
  ["/docs", "Your first grid, in one file", DocsGettingStartedPage],
  ["/docs/bulk-edit", "Build your first table", BulkEditDocsPage],
  ["/docs/keyboard", "Keyboard shortcuts", KeyboardDocsPage],
  ["/docs/columns", "Columns", ColumnsDocsPage],
  ["/docs/cell-types", "Cell types", CellTypesDocsPage],
  ["/docs/custom-cells", "Custom cells", CustomCellsDocsPage],
  ["/docs/editing", "Editing", EditingDocsPage],
  ["/docs/selection-clipboard", "Copy, paste and selection", SelectionClipboardDocsPage],
  ["/docs/paste-from-excel", "Paste from Excel", PasteFromExcelDocsPage],
  ["/docs/fill-undo", "Fill and undo", FillUndoDocsPage],
  ["/docs/rows", "Add and delete rows", RowsDocsPage],
  ["/docs/sorting-filtering", "Sort and filter", SortingFilteringDocsPage],
  ["/docs/find", "Find and replace", FindDocsPage],
  ["/docs/row-selection", "Select rows", RowSelectionDocsPage],
  ["/docs/totals", "Totals", TotalsDocsPage],
  ["/docs/validation", "Validation", ValidationDocsPage],
  ["/docs/forms", "Forms and errors", FormsDocsPage],
  ["/docs/saving", "Saving and drafts", SavingDocsPage],
  ["/docs/server-data", "Server data", ServerDataDocsPage],
  ["/docs/pagination", "Pages", PaginationDocsPage],
  ["/docs/csv", "CSV", CsvDocsPage],
  ["/docs/toolbar", "Menu bar and menus", ToolbarDocsPage],
  ["/docs/sizing", "Size and scrolling", SizingDocsPage],
  ["/docs/theming", "Theming", ThemingDocsPage],
  ["/docs/translation", "Translation", TranslationDocsPage],
  ["/docs/accessibility", "Accessibility", AccessibilityDocsPage],
  ["/docs/api", "API reference", ApiReferencePage],
  ["/docs/controlled-state", "Controlled state", ControlledStateDocsPage],
  ["/docs/performance", `One edit in a million rows takes ${headlineEdit}`, PerformanceDocsPage],
  ["/docs/compare", "Gridly or gridcn?", CompareDocsPage],
];

const knownRoutes = new Set([
  "/",
  "/playground",
  "/playground?columns=120",
  "/playground?rows=1000000",
  "/themes",
  "/changelog",
  ...docsPages.map(([href]) => href),
]);

function assertKnownInternalLinks(container: HTMLElement) {
  const links = Array.from(container.querySelectorAll<HTMLAnchorElement>("a[href^='/']"));
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    const path = link.getAttribute("href")?.split("#")[0] ?? "";
    expect(knownRoutes.has(path), `Unknown internal link: ${link.getAttribute("href")}`).toBe(true);
  }
}

describe("documentation site", () => {
  afterEach(() => {
    cleanup();
    route.pathname = "/docs/editing";
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  // One test for each page: all of them in one test outgrew the time limit on a busy machine.
  it.each(docsPages)(
    "%s has its heading, valid internal links and the sections in the navigation data",
    (href, expectedTitle, Page) => {
      const { container } = render(createElement(Page));
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(expectedTitle);
      assertKnownInternalLinks(container);

      const rendered = Array.from(container.querySelectorAll("section[id]"), (section) => ({
        id: section.id,
        title: section.querySelector("h2")?.textContent,
      }));
      const listed = docsEntries.find((page) => page.href === href)?.sections;
      expect(rendered).toEqual(listed?.map(({ id, title }) => ({ id, title })));
    },
  );

  it("lists every page in the navigation data", () => {
    expect(docsEntries.map((page) => page.href)).toEqual(docsPages.map(([href]) => href));
  });

  it("finds pages and sections by name, keyword and several words", () => {
    expect(searchDocs("  ")).toEqual([]);
    expect(searchDocs("nothing like this")).toEqual([]);
    expect(searchDocs("UNDO")[0]).toEqual({ href: "/docs/fill-undo", title: "Fill and undo" });
    expect(searchDocs("columnPinning").map(({ href }) => href)).toContain("/docs/columns#pinning");
    // One word from the page, one from the section.
    expect(searchDocs("columns order").map(({ href }) => href)).toContain("/docs/columns#order");
  });

  it("searches from the header with the keyboard", () => {
    const { container } = render(createElement(DocsSearch));
    const input = screen.getByRole("searchbox", { name: "Search docs" });
    fireEvent.keyDown(document.body, { key: "/" });
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "pinning" } });
    const results = screen.getByRole("list", { name: "Search results" });
    const links = Array.from(results.querySelectorAll("a"));
    expect(links.map((link) => link.getAttribute("href"))).toContain("/docs/columns#pinning");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(document.activeElement).toBe(links[0]);
    fireEvent.keyDown(links[0]!, { key: "ArrowUp" });
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(container.textContent).toContain("No matching pages");
    fireEvent.keyDown(input, { key: "Escape" });
    expect((input as HTMLInputElement).value).toBe("");
    expect(container.textContent).not.toContain("No matching pages");
  });

  it("closes the search results on a click elsewhere and after a choice", () => {
    render(createElement(DocsSearch));
    const input = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search docs" });
    const results = () => screen.queryByRole("list", { name: "Search results" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "pinning" } });
    expect(results()).not.toBeNull();
    fireEvent.pointerDown(document.body);
    expect(results()).toBeNull();

    fireEvent.focus(input);
    fireEvent.click(results()!.querySelector("a")!);
    expect(results()).toBeNull();
    expect(input.value).toBe("");
  });

  it("leaves the search key to a field that is being typed in", () => {
    render(createElement(DocsSearch));
    const field = document.body.appendChild(document.createElement("input"));
    field.focus();
    fireEvent.keyDown(field, { key: "/" });
    expect(document.activeElement).toBe(field);
    field.remove();
  });

  it("outlines the current page and links to its neighbours", () => {
    render(createElement(DocsToc));
    const outline = screen.getByRole("navigation", { name: "On this page" });
    expect(Array.from(outline.querySelectorAll("a"), (link) => link.getAttribute("href"))).toEqual([
      "#how-to-use-it",
      "#column-editors",
      "#commit-and-cancel",
      "#lock-some-rows",
      "#options",
      "#good-to-know",
    ]);
    expect(outline.querySelector("[aria-current='location']")?.textContent).toBe("How to use it");
    cleanup();

    const pagerLinks = () =>
      Array.from(render(createElement(DocsPager)).container.querySelectorAll("a"), (link) =>
        link.getAttribute("href"),
      );
    expect(pagerLinks()).toEqual(["/docs/custom-cells", "/docs/selection-clipboard"]);
    cleanup();
    route.pathname = "/docs/compare";
    expect(pagerLinks()).toEqual(["/docs/performance"]);
  });

  it("copies a code sample and reports a refused clipboard", async () => {
    const code = 'const name = "Maya"; // sample';
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error());
    vi.stubGlobal(
      "navigator",
      Object.assign(Object.create(navigator), { clipboard: { writeText } }),
    );
    try {
      const { container } = render(createElement(CodeBlock, { title: "sample.ts", code }));
      expect(container.querySelector("pre code")?.textContent).toBe(code);
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
      fireEvent.click(await screen.findByRole("button", { name: "Copied" }));
      expect(await screen.findByRole("button", { name: "Copy failed" })).toBeTruthy();
      expect(writeText).toHaveBeenCalledWith(code);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("marks one primary link as the current page", () => {
    for (const [pathname, expected] of [
      ["/", ["/"]],
      ["/docs", ["/docs"]],
      ["/docs/api", ["/docs"]],
      ["/playground", ["/playground"]],
      ["/changelog", ["/changelog"]],
    ] as const) {
      route.pathname = pathname;
      const { container } = render(createElement(SiteHeader));
      const current = Array.from(container.querySelectorAll('a[aria-current="page"]'));
      expect(current.map((link) => link.getAttribute("href"))).toEqual(expected);
      cleanup();
    }
  });

  // A value the stylesheet wraps over several lines is one line in the docs.
  const flat = (value: string) =>
    value.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").trim();

  it("documents every theme token with the default shipped in the stylesheet", () => {
    const css = readFileSync(resolve("packages/themes/src/styles.css"), "utf8");
    const defaults = css.slice(css.indexOf(":where(:root) {"), css.indexOf("\n}"));
    const shipped = Array.from(defaults.matchAll(/(--gridly-[\w-]+):\s*([^;]+);/g), (match) => [
      match[1],
      flat(match[2] ?? ""),
    ]);
    expect(shipped.length).toBeGreaterThan(0);

    const { container } = render(createElement(ApiReferencePage));
    const documented = Array.from(container.querySelectorAll("#styling tbody tr"), (row) =>
      Array.from(row.querySelectorAll("td"), (cell) => flat(cell.textContent ?? "")),
    ).filter(([name]) => name?.startsWith("--gridly-"));
    expect(documented).toEqual(shipped);
  });

  it("provides primary, docs and footer navigation with active docs state", () => {
    const header = render(createElement(SiteHeader));
    assertKnownInternalLinks(header.container);
    const activeHeader = header.container.querySelector('a[aria-current="page"]');
    expect(activeHeader?.getAttribute("href")).toBe("/docs");
    cleanup();

    const docsNav = render(createElement(DocsNav, { version: "1.2.3" }));
    assertKnownInternalLinks(docsNav.container);
    const activeDocs = docsNav.container.querySelectorAll('a[aria-current="page"]');
    // Once in the phone's menu and once in the column; CSS shows one of them.
    expect(Array.from(activeDocs, (link) => link.getAttribute("href"))).toEqual([
      "/docs/editing",
      "/docs/editing",
    ]);
    expect(docsNav.container.textContent).toContain("Controlled state");
    cleanup();

    // The docs end their own text column, so the site footer stays away from them.
    const docsFooter = render(createElement(DocsFooter));
    assertKnownInternalLinks(docsFooter.container);
    expect(docsFooter.container.textContent).toContain("Gridly");
    cleanup();
    expect(render(createElement(SiteFooter)).container.textContent).toBe("");
    cleanup();

    route.pathname = "/";
    const footer = render(createElement(SiteFooter));
    assertKnownInternalLinks(footer.container);
    expect(footer.container.textContent).toContain("Gridly");
  });

  it("lists every page under the title of its group, with nothing to expand", () => {
    const { container } = render(createElement(DocsNav, { version: "1.2.3" }));
    // The column's menu comes last.
    const column = Array.from(container.querySelectorAll<HTMLElement>(".menu")).at(-1)!;
    expect(Array.from(column.querySelectorAll(".menu-title"), (title) => title.textContent)).toEqual(
      docsGroups.map((group) => group.title),
    );
    expect(column.querySelectorAll("a")).toHaveLength(docsEntries.length);
    expect(column.querySelector("[aria-expanded], details, [inert]")).toBeNull();
    const card = container.querySelector("a[href='/changelog']")!;
    expect(card.textContent).toContain("Gridly 1.2.3");
  });

  it("moves through the pages with the arrow keys", () => {
    const { container } = render(createElement(DocsNav, { version: "1.2.3" }));
    const links = Array.from(container.querySelectorAll(".menu")).at(-1)!.querySelectorAll("a");
    links[0]!.focus();
    fireEvent.keyDown(links[0]!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(links[1]);
    fireEvent.keyDown(links[1]!, { key: "ArrowUp" });
    expect(document.activeElement).toBe(links[0]);
  });

  it("opens the phone's menu from the bar, and closes it on Escape and on arrival", () => {
    const nav = () => createElement(DocsNav, { version: "1.2.3" });
    const view = render(nav());
    const bar = screen.getByRole("button", { name: /Edit \/ Editing/ });
    const open = () => bar.getAttribute("aria-expanded") === "true";
    const sheet = view.container.querySelector(".docs-sheet-menu")!;
    expect(sheet.hasAttribute("inert")).toBe(true);

    fireEvent.click(bar);
    expect(open()).toBe(true);
    expect(sheet.hasAttribute("inert")).toBe(false);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(open()).toBe(false);

    fireEvent.click(bar);
    route.pathname = "/docs/api";
    view.rerender(nav());
    expect(open()).toBe(false);
    route.pathname = "/docs/editing";
  });
});
