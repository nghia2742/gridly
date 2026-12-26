import type { LineIconName } from "@/components/line-icon";

export interface DocsSectionEntry {
  /** Anchor of the section; a test keeps it equal to the rendered page. */
  id: string;
  title: string;
  /** Words people search for that the title does not contain. */
  keywords?: string;
}

export interface DocsPageEntry {
  href: string;
  label: string;
  icon: LineIconName;
  sections: DocsSectionEntry[];
}

/** Every documentation page, in reading order. The navigation, search, outline and pager use it. */
export const docsGroups: Array<{ title: string; pages: DocsPageEntry[] }> = [
  {
    title: "Start",
    pages: [
      {
        href: "/docs",
        label: "Getting started",
        icon: "book",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example edit fill paste undo" },
          {
            id: "render-your-first-grid",
            title: "Render your first grid",
            keywords:
              "quick start install installation npm pnpm yarn bun setup package data columns getRowId onSubmit next.js use client",
          },
          { id: "next-steps", title: "What do you need to do?", keywords: "next steps guides" },
          {
            id: "current-limits",
            title: "Current limits",
            keywords: "height virtual clipboard touch search formula grouping version",
          },
        ],
      },
    ],
  },
  {
    title: "Cells",
    pages: [
      {
        href: "/docs/cell-types",
        label: "Cell types",
        icon: "types",
        sections: [
          {
            id: "the-types",
            title: "The types",
            keywords:
              "text number select checkbox date datetime time currency money percent link url email multi-select tags long text gallery",
          },
          { id: "try-it", title: "Try it", keywords: "demo example stored value" },
          {
            id: "choose-a-type",
            title: "Choose a type",
            keywords: "editor column infer format searchable options locale",
          },
          {
            id: "pasted-dates-and-amounts",
            title: "Pasted dates and amounts",
            keywords: "dateOrder dmy mdy ambiguous currency symbol locale separator percent",
          },
          { id: "compare", title: "Compare", keywords: "paste cut csv import stored value" },
          {
            id: "need-another-cell-type",
            title: "Need another cell type?",
            keywords: "request issue custom renderEditor",
          },
        ],
      },
      {
        href: "/docs/editing",
        label: "Editing & validation",
        icon: "edit",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "column-editors",
            title: "Column editors",
            keywords: "editable text number select checkbox F2 double-click typing touch",
          },
          {
            id: "lock-some-rows",
            title: "Lock some rows",
            keywords: "editable function row read-only closed permission",
          },
          {
            id: "compare-two-cells",
            title: "Compare two cells",
            keywords: "validate row cross-field start end date",
          },
          {
            id: "validation-order",
            title: "Validation order",
            keywords: "validate schema zod error",
          },
          {
            id: "commit-and-cancel",
            title: "Commit and cancel",
            keywords: "enter escape tab blur save onSubmit",
          },
        ],
      },
      {
        href: "/docs/validation",
        label: "Validation examples",
        icon: "status",
        sections: [
          {
            id: "built-in-defaults",
            title: "Built-in defaults",
            keywords: "text number empty undefined invalid number editor kind",
          },
          {
            id: "validate-function",
            title: "Validate function",
            keywords: "validate email regex range min length oneOf required",
          },
          { id: "zod-schema", title: "Zod schema", keywords: "schema zod optional enum int" },
          { id: "precedence", title: "Precedence", keywords: "order validate schema wins" },
          {
            id: "custom-editors",
            title: "Custom editors",
            keywords: "renderEditor commit date weekday",
          },
          {
            id: "paste-cut-and-fill",
            title: "Paste, cut and fill",
            keywords: "clipboard tsv invalid keep errors save blocked",
          },
          { id: "async-checks", title: "Async checks", keywords: "validateAsync unique username" },
          { id: "server-errors", title: "Server errors", keywords: "onSubmit 422 reject" },
          {
            id: "error-sources-and-limits",
            title: "Error sources and limits",
            keywords: "source validation async server cross-field row",
          },
        ],
      },
      {
        href: "/docs/choice-editors",
        label: "Select & checkbox",
        icon: "checkbox",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          { id: "columns", title: "Columns", keywords: "editor select checkbox options label value" },
          { id: "keys", title: "Keys", keywords: "space toggle enter escape tab f2" },
          { id: "validation", title: "Validation", keywords: "option required empty boolean" },
          {
            id: "paste-cut-and-fill",
            title: "Paste, cut and fill",
            keywords: "clipboard csv true false yes no label",
          },
        ],
      },
      {
        href: "/docs/selection-clipboard",
        label: "Selection & clipboard",
        icon: "select",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "active-cell-and-selection",
            title: "Active cell and selection",
            keywords: "focus range shift ctrl click drag touch tap long press",
          },
          {
            id: "copy-cut-and-paste",
            title: "Copy, cut and paste",
            keywords: "excel tsv spreadsheet",
          },
          {
            id: "read-the-state-in-your-app",
            title: "Read the state in your app",
            keywords: "activeCell cellSelection controlled",
          },
        ],
      },
      {
        href: "/docs/fill-undo",
        label: "Fill & undo",
        icon: "fill",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          { id: "drag-to-fill", title: "Drag to fill", keywords: "handle repeat pattern autofill series count" },
          { id: "undo-and-redo", title: "Undo and redo", keywords: "history ctrl z y" },
          {
            id: "when-your-app-changes-the-data",
            title: "When your app changes the data",
            keywords: "conflict reject history",
          },
          {
            id: "start-with-an-empty-history",
            title: "Start with an empty history",
            keywords: "key reset",
          },
        ],
      },
      {
        href: "/docs/custom-cells",
        label: "Custom cells & editors",
        icon: "custom",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example select" },
          { id: "cell-rendering", title: "Cell rendering", keywords: "cell context renderer" },
          {
            id: "custom-editor-lifecycle",
            title: "Custom editor lifecycle",
            keywords: "renderEditor commit cancel",
          },
          {
            id: "example-a-date-editor",
            title: "Example: a date editor",
            keywords: "date picker calendar input renderEditor",
          },
        ],
      },
    ],
  },
  {
    title: "Columns and rows",
    pages: [
      {
        href: "/docs/columns",
        label: "Columns",
        icon: "columns",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          { id: "column-menu", title: "Column menu", keywords: "dots settings options icon" },
          {
            id: "widths",
            title: "Widths",
            keywords: "resize width minWidth maxWidth columnSizing fit to content autosize",
          },
          { id: "pinning", title: "Pinning", keywords: "freeze sticky columnPinning left right" },
          { id: "order", title: "Order", keywords: "reorder move drag columnOrder" },
          { id: "header-groups", title: "Header groups", keywords: "group name above headers" },
          {
            id: "hiding",
            title: "Hiding",
            keywords: "hide show columnVisibility hideable checklist",
          },
          {
            id: "wide-grids",
            title: "Wide grids",
            keywords: "column virtualization columnVirtualization columnOverscan aria-colcount many columns",
          },
          {
            id: "keep-the-layout-in-your-app",
            title: "Keep the layout in your app",
            keywords: "controlled save state",
          },
        ],
      },
      {
        href: "/docs/rows",
        label: "Add & delete rows",
        icon: "plus",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example add delete duplicate" },
          {
            id: "let-users-add-rows",
            title: "Let users add rows",
            keywords: "createRow new id addRows insertRow duplicateRow deleteRows",
          },
          {
            id: "the-row-menu",
            title: "The row menu",
            keywords: "right-click context menu insert above below duplicate rowMenu",
          },
          {
            id: "paste-past-the-last-row",
            title: "Paste past the last row",
            keywords: "pasteOverflow addRows clip excel",
          },
          {
            id: "save-the-rows",
            title: "Save the rows",
            keywords: "onSubmit addedRows deletedRows ids server temporary setRowId",
          },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "sort filter errors undo limits drag",
          },
        ],
      },
      {
        href: "/docs/sorting-filtering",
        label: "Sorting, filtering & find",
        icon: "sort",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "sorting",
            title: "Sorting",
            keywords: "sortable ascending descending several columns multi shift",
          },
          {
            id: "filtering",
            title: "Filtering",
            keywords:
              "filterable contains equals greater between before after empty checklist filterKind condition",
          },
          {
            id: "find-and-replace",
            title: "Find and replace",
            keywords: "search ctrl f match case whole cell replace all",
          },
          { id: "row-identity", title: "Row identity", keywords: "getRowId stable id" },
          {
            id: "controlled-and-uncontrolled",
            title: "Controlled and uncontrolled",
            keywords: "defaultSorting defaultColumnFilters",
          },
        ],
      },
      {
        href: "/docs/row-selection",
        label: "Row selection & totals",
        icon: "checkbox",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "select-rows",
            title: "Select rows",
            keywords: "checkbox bulk action rowSelection selectableRows renderSelectionActions",
          },
          {
            id: "totals",
            title: "Totals",
            keywords: "summary sum average min max count footer",
          },
        ],
      },
      {
        href: "/docs/pagination",
        label: "Pages",
        icon: "book",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "turn-pages-on",
            title: "Turn pages on",
            keywords: "pagination pager defaultPagination pageSize pageSizeOptions rows per page",
          },
          {
            id: "what-covers-all-pages",
            title: "What covers all pages",
            keywords: "paste undo errors save draft select all",
          },
          {
            id: "your-own-bar",
            title: "Your own bar",
            keywords: "renderPagination pagination onPaginationChange controlled url",
          },
          { id: "or-scroll", title: "Or scroll", keywords: "server useGridServerData virtual" },
        ],
      },
      {
        href: "/docs/csv",
        label: "CSV import & export",
        icon: "download",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "export-and-import-helpers",
            title: "Export and import helpers",
            keywords: "exportCsv importCsv file",
          },
          {
            id: "typed-import",
            title: "Typed import",
            keywords: "csvParsers parsers number boolean date convert",
          },
        ],
      },
    ],
  },
  {
    title: "Forms",
    pages: [
      {
        href: "/docs/bulk-edit",
        label: "Build a bulk-edit table",
        icon: "steps",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "step-1-describe-the-columns",
            title: "Step 1: Describe the columns",
            keywords: "tutorial walkthrough editable validate getRowId",
          },
          {
            id: "step-2-run-the-form",
            title: "Step 2: Run the form",
            keywords: "useGridForm gridProps",
          },
          {
            id: "step-3-list-the-errors",
            title: "Step 3: List the errors",
            keywords: "GridErrorList paste fix",
          },
          { id: "step-4-save-once", title: "Step 4: Save once", keywords: "onSubmit server 422" },
          {
            id: "step-5-check-on-the-server",
            title: "Step 5: Check on the server",
            keywords: "validateAsync unique",
          },
          {
            id: "undo-and-redo-buttons",
            title: "Undo and redo buttons",
            keywords: "form.undo form.redo canUndo canRedo toolbar history",
          },
          {
            id: "large-pastes",
            title: "Large pastes",
            keywords: "performance 10,000 rows speed",
          },
        ],
      },
      {
        href: "/docs/forms",
        label: "Bulk-edit forms",
        icon: "form",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "the-short-way",
            title: "The short way",
            keywords: "onSubmit actions renderActions editable read-only",
          },
          {
            id: "replace-the-bar",
            title: "Replace the bar",
            keywords: "renderActions toolbar buttons custom save discard undo",
          },
          {
            id: "set-up-a-form",
            title: "Set up a form",
            keywords: "useGridForm gridProps draft initialData",
          },
          { id: "changed-cells", title: "Changed cells", keywords: "changes isDirty diff dirty" },
          {
            id: "invalid-values-stay",
            title: "Invalid values stay",
            keywords: "paste fill keep errors number editor",
          },
          {
            id: "cell-markers",
            title: "Cell markers",
            keywords: "gridly-cell-changed gridly-cell-invalid aria-invalid",
          },
          { id: "reset-the-draft", title: "Reset the draft", keywords: "discard reset" },
        ],
      },
      {
        href: "/docs/form-errors-submit",
        label: "Errors & submit",
        icon: "send",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          { id: "the-error-list", title: "The error list", keywords: "GridErrorList errors" },
          { id: "go-to-a-cell", title: "Go to a cell", keywords: "goToCell focus scroll filter" },
          {
            id: "submit-all-changes",
            title: "Submit all changes",
            keywords: "onSubmit submit save isSubmitting changedRows",
          },
          {
            id: "submit-outcomes",
            title: "Submit outcomes",
            keywords: "submitted partial blocked rejected failed busy unchanged status",
          },
          { id: "server-errors", title: "Server errors", keywords: "reject api 422" },
        ],
      },
      {
        href: "/docs/saving",
        label: "Saving",
        icon: "upload",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "save-only-some-rows",
            title: "Save only some rows",
            keywords: "partial save saved others errors savedRowIds unsavedRowIds",
          },
          {
            id: "refuse-a-whole-row",
            title: "Refuse a whole row",
            keywords: "rowErrors row error columnId delete",
          },
          {
            id: "keep-a-draft-over-a-reload",
            title: "Keep a draft over a reload",
            keywords: "persistDraft localStorage autosave restore refresh security sign out",
          },
          {
            id: "when-the-data-has-changed",
            title: "When the data has changed",
            keywords: "restoredDraft dropped conflict missing",
          },
          {
            id: "ask-before-leaving",
            title: "Ask before leaving",
            keywords: "warnOnLeave beforeunload unsaved close tab",
          },
        ],
      },
      {
        href: "/docs/async-validation",
        label: "Async validation",
        icon: "pending",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "check-a-column",
            title: "Check a column",
            keywords: "validateAsync server unique batch",
          },
          { id: "stale-results", title: "Stale results", keywords: "abort signal race" },
          {
            id: "pending-cells",
            title: "Pending cells",
            keywords: "pendingCells isValidating gridly-cell-pending loading",
          },
          {
            id: "failures-and-submit",
            title: "Failures and submit",
            keywords: "error retry network",
          },
        ],
      },
    ],
  },
  {
    title: "Your app",
    pages: [
      {
        href: "/docs/server-data",
        label: "Server data",
        icon: "download",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "load-the-rows-in-view",
            title: "Load the rows in view",
            keywords: "useGridServerData getRows pageSize queryKey infinite scroll lazy retry refresh",
          },
          {
            id: "what-your-server-answers",
            title: "What your server answers",
            keywords: "rowCount totals sorting filters offset limit unique sql",
          },
          {
            id: "edit-and-save",
            title: "Edit and save",
            keywords: "formOptions conflicts draft submit",
          },
          {
            id: "without-the-hook",
            title: "Without the hook",
            keywords: "manualSorting manualFiltering filterChoices pagination pages react query",
          },
          {
            id: "limits",
            title: "Limits",
            keywords: "select all find export csv ssr rows maximum",
          },
        ],
      },
      {
        href: "/docs/sizing",
        label: "Size & scrolling",
        icon: "rows",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          { id: "height", title: "Height", keywords: "height vh percent container 400" },
          {
            id: "rows",
            title: "Rows",
            keywords: "virtualization overscan rowHeight 10,000 performance",
          },
          {
            id: "loading-and-empty",
            title: "Loading and empty",
            keywords: "loading skeleton placeholder emptyState no data",
          },
          { id: "server-rendering", title: "Server rendering", keywords: "ssr hydration next.js" },
        ],
      },
      {
        href: "/docs/accessibility",
        label: "Touch & accessibility",
        icon: "person",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "name-the-grid",
            title: "Name the grid",
            keywords: "aria-label aria-labelledby screen reader",
          },
          {
            id: "what-screen-readers-get",
            title: "What screen readers get",
            keywords: "aria role grid rowcount colcount invalid busy",
          },
          { id: "touch", title: "Touch", keywords: "tap long press swipe mobile phone tablet" },
          {
            id: "input-methods",
            title: "Input methods",
            keywords: "ime composition vietnamese telex japanese chinese",
          },
          { id: "what-is-not-tested", title: "What is not tested", keywords: "limits devices" },
        ],
      },
      {
        href: "/docs/translation",
        label: "Texts & translation",
        icon: "language",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example vietnamese" },
          {
            id: "replace-the-texts",
            title: "Replace the texts",
            keywords: "labels i18n localization language vietnamese defaultLabels",
          },
          {
            id: "the-groups",
            title: "The groups",
            keywords: "menu filter find form rows errors cells",
          },
          {
            id: "dates-and-amounts",
            title: "Dates and amounts",
            keywords: "locale currency separator format",
          },
          {
            id: "what-stays-as-it-is",
            title: "What stays as it is",
            keywords: "limits browser date field csv",
          },
        ],
      },
      {
        href: "/docs/controlled-state",
        label: "Controlled state",
        icon: "state",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          {
            id: "state-domains-and-props",
            title: "State domains and props",
            keywords: "default on change callback",
          },
          { id: "examples", title: "Examples", keywords: "useState uncontrolled" },
          { id: "edge-cases", title: "Edge cases", keywords: "reset null reject" },
        ],
      },
      {
        href: "/docs/theming",
        label: "Theming",
        icon: "theme",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo example" },
          { id: "import-and-override", title: "Import and override", keywords: "css stylesheet" },
          {
            id: "light-and-dark-mode",
            title: "Light and dark mode",
            keywords: "dark light mode theme prefers-color-scheme night toggle",
          },
          {
            id: "shadcn-ui",
            title: "Use with shadcn/ui",
            keywords: "shadcn tailwind design tokens css background primary",
          },
          {
            id: "selected-tokens",
            title: "Selected tokens",
            keywords: "variables color custom properties",
          },
        ],
      },
    ],
  },
  {
    title: "Reference",
    pages: [
      {
        href: "/docs/compare",
        label: "Compare with other grids",
        icon: "select",
        sections: [
          {
            id: "when-to-pick-another",
            title: "When to pick another library",
            keywords: "choose alternative",
          },
          {
            id: "at-a-glance",
            title: "At a glance",
            keywords:
              "tanstack table ag grid react-datasheet-grid dice ui gridcn alternatives licence license",
          },
          {
            id: "where-gridly-is-weaker-today",
            title: "Where Gridly is weaker today",
            keywords: "limitations drawbacks",
          },
          { id: "how-this-was-checked", title: "How this was checked", keywords: "sources date" },
          { id: "sources", title: "Sources" },
        ],
      },
      {
        href: "/docs/performance",
        label: "Performance",
        icon: "score",
        sections: [
          {
            id: "at-a-glance",
            title: "At a glance",
            keywords: "10,000 rows virtualization paste sort edit columns speed chart",
          },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "benchmark report limits slow large paste measure",
          },
        ],
      },
      {
        href: "/docs/keyboard",
        label: "Keyboard shortcuts",
        icon: "keyboard",
        sections: [
          { id: "move-and-select", title: "Move and select", keywords: "arrow tab enter shift home end page select all" },
          { id: "edit", title: "Edit", keywords: "F2 enter escape space checkbox typing delete backspace" },
          {
            id: "clipboard-and-history",
            title: "Clipboard and history",
            keywords: "ctrl cmd copy cut paste undo redo",
          },
          {
            id: "find-and-replace",
            title: "Find and replace",
            keywords: "ctrl f next previous match",
          },
          { id: "column-headers", title: "Column headers", keywords: "sort menu" },
          { id: "cancel-a-drag", title: "Cancel a drag", keywords: "escape" },
          {
            id: "when-shortcuts-are-ignored",
            title: "When shortcuts are ignored",
            keywords: "ime composition input",
          },
        ],
      },
      {
        href: "/docs/api",
        label: "API reference",
        icon: "code",
        sections: [
          {
            id: "props",
            title: "Grid props",
            keywords: "data columns getRowId className overscan columnVirtualization columnOverscan rowHeight onSubmit actions",
          },
          {
            id: "columns",
            title: "Column definition",
            keywords: "GridColumnDef accessorKey header editable filterable width icon",
          },
          {
            id: "contexts",
            title: "Renderer and editor contexts",
            keywords: "GridCellContext GridEditorContext",
          },
          { id: "state-types", title: "State types", keywords: "GridSortingState CellAddress" },
          { id: "csv", title: "CSV helpers", keywords: "exportCsv importCsv csvParsers columnVisibility" },
          {
            id: "forms",
            title: "Forms",
            keywords: "useGridForm GridErrorList GridForm submit validateAsync persistDraft",
          },
          {
            id: "server-data",
            title: "Server data",
            keywords: "useGridServerData GridServerRequest GridServerResult getRows",
          },
          { id: "exports", title: "Exported types", keywords: "typescript" },
          {
            id: "core",
            title: "Core package",
            keywords: "gridly-core headless parseTsv parseCsv TransactionHistory applyBatch",
          },
          { id: "styling", title: "Styling", keywords: "class token css variable" },
        ],
      },
    ],
  },
];

export const docsPages: DocsPageEntry[] = docsGroups.flatMap((group) => group.pages);

export interface DocsSearchResult {
  href: string;
  title: string;
  /** Page the section belongs to; absent for a page itself. */
  page?: string;
}

/** Pages whose name has every word, then sections that match at least one word themselves. */
export function searchDocs(query: string): DocsSearchResult[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const pageHits: DocsSearchResult[] = [];
  const sectionHits: DocsSearchResult[] = [];
  for (const page of docsPages) {
    const label = page.label.toLowerCase();
    if (words.every((word) => label.includes(word))) {
      pageHits.push({ href: page.href, title: page.label });
    }
    for (const section of page.sections) {
      const text = `${section.title} ${section.keywords ?? ""}`.toLowerCase();
      const matches =
        words.some((word) => text.includes(word)) &&
        words.every((word) => text.includes(word) || label.includes(word));
      if (!matches) continue;
      sectionHits.push({
        href: `${page.href}#${section.id}`,
        title: section.title,
        page: page.label,
      });
    }
  }
  return [...pageHits, ...sectionHits];
}
