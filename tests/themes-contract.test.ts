// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

const stylesPath = join(process.cwd(), "packages", "themes", "src", "styles.css");
const apiDocsPath = join(process.cwd(), "docs", "API.md");

function tokensIn(text: string): string[] {
  return [...text.matchAll(/--gridly-[a-z0-9-]+(?=\s*:)/g)].map((match) => match[0]);
}

describe("themes styling contract", () => {
  const styles = readFileSync(stylesPath, "utf8");
  const apiDocs = readFileSync(apiDocsPath, "utf8");

  it("ships an optional plain-CSS stylesheet without Tailwind directives", () => {
    const cssRules = styles.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(styles).not.toMatch(/@tailwind\b/);
    expect(styles).not.toMatch(/@import\s+["']tailwindcss/);
    expect(styles).toContain(":where(:root)");
    expect(cssRules).not.toContain("!important");
  });

  it("defines CSS variables for colors, spacing, borders and focus states", () => {
    const tokens = new Set(tokensIn(styles));
    const required = [
      "--gridly-color-bg",
      "--gridly-color-text",
      "--gridly-color-muted",
      "--gridly-color-border",
      "--gridly-color-header-bg",
      "--gridly-color-header-text",
      "--gridly-color-row-hover-bg",
      "--gridly-color-selection-bg",
      "--gridly-color-active-bg",
      "--gridly-color-active-ring",
      "--gridly-color-control-bg",
      "--gridly-color-control-border",
      "--gridly-color-error",
      "--gridly-spacing-cell-x",
      "--gridly-spacing-cell-y",
      "--gridly-spacing-header-gap",
      "--gridly-border-width",
      "--gridly-border-style",
      "--gridly-border-radius",
      "--gridly-font-family",
      "--gridly-font-size",
      "--gridly-line-height",
      "--gridly-focus-ring-color",
      "--gridly-focus-ring-width",
      "--gridly-focus-ring-offset",
      "--gridly-focus-ring-style",
    ];
    for (const token of required) {
      expect(tokens.has(token), `missing token ${token}`).toBe(true);
    }
  });

  it("keeps every token default in the zero-specificity root block", () => {
    const defaultBlock = styles.match(/:where\(:root\)\s*\{([\s\S]*?)\}/);
    expect(defaultBlock).not.toBeNull();
    const declared = new Set(tokensIn(styles));
    const defaults = new Set(tokensIn(defaultBlock?.[1] ?? ""));
    expect(defaults).toEqual(declared);
  });

  it("declares a default for every token it uses", () => {
    const declared = new Set(tokensIn(styles));
    const used = new Set(
      [...styles.matchAll(/var\(\s*(--gridly-[a-z0-9-]+)/g)].map((match) => match[1]),
    );
    expect(used.size).toBeGreaterThan(0);
    expect([...used].filter((token) => !declared.has(token ?? ""))).toEqual([]);
  });

  it("keeps the header visible while scrolling", () => {
    const header = styles.match(/\.gridly-header\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(header).toMatch(/position:\s*sticky/);
    expect(header).toMatch(/top:\s*0/);
    // Collapsed borders would scroll away from a sticky header.
    expect(styles).toMatch(/border-collapse:\s*separate/);
  });

  it("styles every documented semantic class with an exact selector boundary", () => {
    const semanticClasses = [
      "gridly-grid",
      "gridly-table",
      "gridly-header",
      "gridly-header-row",
      "gridly-header-cell",
      "gridly-header-sort",
      "gridly-sort-indicator",
      "gridly-filter-input",
      "gridly-header-cell-pinned",
      "gridly-header-label",
      "gridly-header-required",
      "gridly-header-state",
      "gridly-header-pin",
      "gridly-column-menu-button",
      "gridly-column-menu",
      "gridly-column-menu-section",
      "gridly-column-menu-title",
      "gridly-column-menu-controls",
      "gridly-column-menu-value",
      "gridly-column-menu-item",
      "gridly-column-menu-field",
      "gridly-column-menu-group",
      "gridly-column-menu-header",
      "gridly-column-menu-columns",
      "gridly-column-menu-check",
      "gridly-row-menu",
      "gridly-load-failure",
      "gridly-column-filter",
      "gridly-column-filter-condition",
      "gridly-column-filter-values",
      "gridly-column-filter-choices",
      "gridly-sort-place",
      "gridly-find-bar",
      "gridly-find-row",
      "gridly-find-field",
      "gridly-find-status",
      "gridly-find-tools",
      "gridly-find-button",
      "gridly-cell-match",
      "gridly-resize-handle",
      "gridly-header-icon",
      "gridly-resize-guide",
      "gridly-drop-indicator",
      "gridly-pin-shadow",
      "gridly-resize-size",
      "gridly-cell-pinned",
      "gridly-header-content",
      "gridly-empty-row",
      "gridly-empty-cell",
      "gridly-row",
      "gridly-cell",
      "gridly-cell-active",
      "gridly-cell-selected",
      "gridly-cell-fill-target",
      "gridly-cell-changed",
      "gridly-cell-invalid",
      "gridly-cell-error",
      "gridly-cell-pending",
      "gridly-pagination",
      "gridly-pagination-size",
      "gridly-pagination-select",
      "gridly-pagination-range",
      "gridly-pagination-link",
      "gridly-pagination-errors",
      "gridly-pagination-pages",
      "gridly-pagination-page",
      "gridly-pagination-button",
      "gridly-frame",
      "gridly-toolbar",
      "gridly-toolbar-selecting",
      "gridly-toolbar-button",
      "gridly-toolbar-icon",
      "gridly-toolbar-separator",
      "gridly-toolbar-custom",
      "gridly-toolbar-status",
      "gridly-toolbar-danger",
      "gridly-toolbar-save",
      "gridly-toolbar-badge",
      "gridly-toolbar-note",
      "gridly-menu",
      "gridly-menu-item",
      "gridly-menu-icon",
      "gridly-menu-label",
      "gridly-menu-hint",
      "gridly-menu-danger",
      "gridly-menu-quick",
      "gridly-menu-separator",
      "gridly-form-button",
      "gridly-form-button-primary",
      "gridly-error-list",
      "gridly-error-list-summary",
      "gridly-error-list-items",
      "gridly-error-list-item",
      "gridly-error-list-more",
      "gridly-fill-handle",
      "gridly-editor-panel",
      "gridly-editor-textarea",
      "gridly-option",
      "gridly-option-label",
      "gridly-option-empty",
      "gridly-tag",
      "gridly-tag-comma",
      "gridly-rating-input",
      "gridly-files",
      "gridly-file",
      "gridly-thumbnail",
      "gridly-file-editor",
      "gridly-file-rows",
      "gridly-file-status",
      "gridly-file-actions",
      "gridly-file-add",
      "gridly-file-drop",
      "gridly-file-icon",
      "gridly-file-info",
      "gridly-file-progress",
      "gridly-file-done",
      "gridly-preview",
      "gridly-preview-bar",
      "gridly-preview-name",
      "gridly-preview-body",
      "gridly-preview-steps",
      "gridly-switch",
      "gridly-bar",
      "gridly-bar-track",
      "gridly-bar-fill",
      "gridly-rating",
      "gridly-rating-full",
      "gridly-rating-rest",
      "gridly-editor-rating",
      "gridly-person",
      "gridly-avatar",
      "gridly-person-hidden",
      "gridly-link-cell",
      "gridly-link",
      "gridly-link-open",
      "gridly-cell-editing",
      "gridly-editor-form",
      "gridly-editor-input",
      "gridly-editor-select",
      "gridly-editor-checkbox",
      "gridly-checkbox",
      "gridly-editor-error",
      "gridly-clipboard-error",
      "gridly-clipboard-note",
      "gridly-paste-bar",
      "gridly-paste-bar-text",
      "gridly-paste-bar-button",
      "gridly-busy",
      "gridly-busy-box",
      "gridly-busy-percent",
      "gridly-busy-cancel",
      "gridly-spacer",
      "gridly-header-group",
      "gridly-header-group-blank",
      "gridly-header-group-label",
      "gridly-row-selected",
      "gridly-select-header",
      "gridly-select-cell",
      "gridly-select-box",
      "gridly-selection-bar",
      "gridly-selection-count",
      "gridly-summary",
      "gridly-summary-cell",
      "gridly-summary-content",
      "gridly-summary-kind",
      "gridly-summary-value",
      "gridly-skeleton-cell",
      "gridly-skeleton",
      "gridly-empty-state-content",
    ];
    for (const className of semanticClasses) {
      const selector = new RegExp(`\\.${className}(?![\\w-])`);
      expect(styles, `stylesheet does not target .${className}`).toMatch(selector);
      expect(apiDocs, `API docs do not document .${className}`).toContain(`\`${className}\``);
    }
  });

  it("keeps row hover from overriding active, selected or editing cell backgrounds", () => {
    const normalized = styles.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    expect(normalized).not.toMatch(/\.gridly-row:hover \.gridly-cell\s*\{/);
    expect(normalized).toContain(
      ".gridly-row:hover .gridly-cell:not(.gridly-cell-active):not(.gridly-cell-selected):not(.gridly-cell-editing)",
    );
  });

  it("documents every theme token in the public API reference", () => {
    const tokens = new Set(tokensIn(styles));
    expect(tokens.size).toBeGreaterThan(0);
    for (const token of tokens) {
      expect(apiDocs, `API docs do not document ${token}`).toContain(token);
    }
  });

  it("maps every color token to shadcn/ui tokens, for the root and for a .dark wrapper", () => {
    const shadcn = readFileSync(
      join(process.cwd(), "packages", "themes", "src", "shadcn.css"),
      "utf8",
    ).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(shadcn).not.toMatch(/@import|@tailwind|@theme|!important/);
    const block = (selector: string) => {
      const start = shadcn.indexOf(`${selector} {`);
      expect(start, selector).toBeGreaterThanOrEqual(0);
      return tokensIn(shadcn.slice(start, shadcn.indexOf("}", start)));
    };
    const shared = block(":not(gridly-none):where(:root, .dark)");
    const colors = [...new Set(tokensIn(styles))]
      .filter((token) => token.includes("-color"))
      .sort();
    for (const mode of [":root:not(.dark)", ".dark"]) {
      const mapped = [...shared, ...block(`:not(gridly-none):where(${mode})`)];
      expect(mapped.filter((token) => token.includes("-color")).sort()).toEqual(colors);
    }
  });

  it("lets consumer overrides win on the root class and an ancestor wrapper", () => {
    const style = document.createElement("style");
    style.textContent = [
      styles,
      ".test-theme-wrapper { --gridly-color-bg: rgb(1, 2, 3); --gridly-color-header-bg: rgb(4, 5, 6); }",
      ".test-theme-root { --gridly-color-bg: rgb(7, 8, 9); }",
    ].join("\n");
    document.head.appendChild(style);
    try {
      const wrapper = document.createElement("div");
      wrapper.className = "test-theme-wrapper";
      wrapper.innerHTML =
        '<div class="gridly-grid"><div class="gridly-header"><div class="gridly-header-row"><div class="gridly-header-cell">Header</div></div></div><table class="gridly-table"><tbody><tr class="gridly-row"><td class="gridly-cell">Cell</td><td class="gridly-cell gridly-cell-active">Active</td><td class="gridly-cell gridly-cell-editing">Editing</td><td class="gridly-cell gridly-cell-selected">Selected</td></tr></tbody></table></div>';
      document.body.appendChild(wrapper);

      const grid = wrapper.querySelector(".gridly-grid") as HTMLElement;
      const header = wrapper.querySelector(".gridly-header") as HTMLElement;
      expect(getComputedStyle(grid).backgroundColor).toBe("rgb(1, 2, 3)");
      expect(getComputedStyle(header).backgroundColor).toBe("rgb(4, 5, 6)");
      expect(getComputedStyle(grid).paddingTop).toBe("0px");

      const rootOverride = document.createElement("div");
      rootOverride.className = "gridly-grid test-theme-root";
      document.body.appendChild(rootOverride);
      expect(getComputedStyle(rootOverride).backgroundColor).toBe("rgb(7, 8, 9)");

      const defaultGrid = document.createElement("div");
      defaultGrid.className = "gridly-grid";
      document.body.appendChild(defaultGrid);
      expect(getComputedStyle(defaultGrid).backgroundColor).toBe("rgb(255, 255, 255)");

      wrapper.remove();
      rootOverride.remove();
      defaultGrid.remove();
    } finally {
      style.remove();
    }
  });
});
