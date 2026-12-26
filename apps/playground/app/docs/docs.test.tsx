// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type ComponentType } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CodeBlock } from "@/components/docs/code-block";
import { DocsNav } from "@/components/docs/docs-nav";
import { DocsPager } from "@/components/docs/docs-pager";
import { docsGroups, docsPages as docsEntries, searchDocs } from "@/components/docs/docs-pages";
import { DocsSearch } from "@/components/docs/docs-search";
import { DocsToc } from "@/components/docs/docs-toc";
import DocsGettingStartedPage from "./page.js";
import EditingDocsPage from "./editing/page.js";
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
import ThemingDocsPage from "./theming/page.js";
import ApiReferencePage from "./api/page.js";
import BulkEditDocsPage from "./bulk-edit/page.js";
import FormsDocsPage from "./forms/page.js";
import FormErrorsSubmitDocsPage from "./form-errors-submit/page.js";
import SavingDocsPage from "./saving/page.js";
import ServerDataDocsPage from "./server-data/page.js";
import AsyncValidationDocsPage from "./async-validation/page.js";
import ValidationDocsPage from "./validation/page.js";
import ChoiceEditorsDocsPage from "./choice-editors/page.js";
import CompareDocsPage from "./compare/page.js";
import SizingDocsPage from "./sizing/page.js";
import AccessibilityDocsPage from "./accessibility/page.js";
import CellTypesDocsPage from "./cell-types/page.js";
import PerformanceDocsPage from "./performance/page.js";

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
  ["/docs/cell-types", "Cell types", CellTypesDocsPage],
  ["/docs/editing", "Editing and validation", EditingDocsPage],
  ["/docs/validation", "Validation examples", ValidationDocsPage],
  ["/docs/choice-editors", "Select and checkbox editors", ChoiceEditorsDocsPage],
  ["/docs/selection-clipboard", "Selection and clipboard", SelectionClipboardDocsPage],
  ["/docs/fill-undo", "Fill and undo", FillUndoDocsPage],
  ["/docs/custom-cells", "Custom cells and editors", CustomCellsDocsPage],
  ["/docs/columns", "Columns", ColumnsDocsPage],
  ["/docs/rows", "Add and delete rows", RowsDocsPage],
  ["/docs/sorting-filtering", "Sorting, filtering and find", SortingFilteringDocsPage],
  ["/docs/row-selection", "Row selection and totals", RowSelectionDocsPage],
  ["/docs/pagination", "Pages", PaginationDocsPage],
  ["/docs/csv", "CSV import and export", CsvDocsPage],
  ["/docs/bulk-edit", "Build a bulk-edit table", BulkEditDocsPage],
  ["/docs/forms", "Bulk-edit forms", FormsDocsPage],
  ["/docs/form-errors-submit", "Errors and submit", FormErrorsSubmitDocsPage],
  ["/docs/saving", "Saving", SavingDocsPage],
  ["/docs/async-validation", "Async validation", AsyncValidationDocsPage],
  ["/docs/server-data", "Server data", ServerDataDocsPage],
  ["/docs/sizing", "Size and scrolling", SizingDocsPage],
  ["/docs/accessibility", "Touch and accessibility", AccessibilityDocsPage],
  ["/docs/translation", "Texts and translation", TranslationDocsPage],
  ["/docs/controlled-state", "Controlled and uncontrolled state", ControlledStateDocsPage],
  ["/docs/theming", "Theming", ThemingDocsPage],
  ["/docs/compare", "Compare with other grids", CompareDocsPage],
  ["/docs/performance", "Performance", PerformanceDocsPage],
  ["/docs/keyboard", "Keyboard shortcuts", KeyboardDocsPage],
  ["/docs/api", "API reference", ApiReferencePage],
];

const knownRoutes = new Set([
  "/",
  "/playground",
  "/playground?columns=120",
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
    expect(searchDocs("UNDO")[0]).toEqual({ href: "/docs/fill-undo", title: "Fill & undo" });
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
      "#try-it",
      "#column-editors",
      "#lock-some-rows",
      "#compare-two-cells",
      "#validation-order",
      "#commit-and-cancel",
    ]);
    expect(outline.querySelector("[aria-current='location']")?.textContent).toBe("Try it");
    cleanup();

    const pagerLinks = () =>
      Array.from(render(createElement(DocsPager)).container.querySelectorAll("a"), (link) =>
        link.getAttribute("href"),
      );
    expect(pagerLinks()).toEqual(["/docs/cell-types", "/docs/validation"]);
    cleanup();
    route.pathname = "/docs/api";
    expect(pagerLinks()).toEqual(["/docs/keyboard"]);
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

  // The phone menu and the sidebar share their state; these read the sidebar, which comes last.
  const groupButton = (title: string) =>
    screen.getAllByRole("button", { name: new RegExp(`^${title}`) }).at(-1)!;
  const isOpen = (title: string) => groupButton(title).getAttribute("aria-expanded") === "true";
  const listOf = (title: string) =>
    document.getElementById(groupButton(title).getAttribute("aria-controls")!)!;

  it("opens the group of the current page and counts the pages of a closed one", () => {
    const { container } = render(createElement(DocsNav, { version: "1.2.3" }));
    expect(isOpen("Cells")).toBe(true);
    expect(listOf("Cells").hasAttribute("inert")).toBe(false);
    expect(isOpen("Forms")).toBe(false);
    expect(listOf("Forms").hasAttribute("inert")).toBe(true);
    const forms = docsGroups.find((group) => group.title === "Forms")!;
    expect(groupButton("Forms").textContent).toContain(`${forms.pages.length} pages`);
    // A group of one page is a plain link.
    expect(screen.queryByRole("button", { name: /^Start/ })).toBeNull();
    const card = container.querySelector("a[href='/changelog']")!;
    expect(card.textContent).toContain("Gridly 1.2.3");
  });

  it("remembers the groups the reader opens, and opens the current one on each arrival", () => {
    const nav = () => createElement(DocsNav, { version: "1.2.3" });
    const view = render(nav());
    fireEvent.click(groupButton("Forms"));
    fireEvent.click(groupButton("Cells"));
    expect(isOpen("Forms")).toBe(true);
    expect(isOpen("Cells")).toBe(false);

    route.pathname = "/docs/api";
    view.rerender(nav());
    expect(isOpen("Reference")).toBe(true);
    route.pathname = "/docs/editing";
    view.rerender(nav());
    expect(isOpen("Cells")).toBe(true);
    cleanup();

    route.pathname = "/docs/api";
    render(nav());
    expect(isOpen("Forms")).toBe(true);
    expect(isOpen("Columns and rows")).toBe(false);
  });

  it("expands and collapses every group, also without storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "getItem").mockReturnValue("not json");
    render(createElement(DocsNav, { version: "1.2.3" }));
    const toggleAll = (name: string) =>
      fireEvent.click(screen.getAllByRole("button", { name }).at(-1)!);
    toggleAll("Expand all");
    expect(["Cells", "Forms", "Your app", "Reference"].every(isOpen)).toBe(true);
    toggleAll("Collapse all");
    expect(["Cells", "Forms", "Your app", "Reference"].some(isOpen)).toBe(false);
  });
});
