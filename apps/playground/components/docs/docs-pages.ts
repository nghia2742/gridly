import { columnProps, exportedTypes, gridProps } from "@/components/docs/api-data";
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
          { id: "vite", title: "Use with Vite", keywords: "vite setup react typescript spa template" },
          { id: "next-steps", title: "What do you need to do?", keywords: "next steps guides" },
          {
            id: "current-limits",
            title: "Current limits",
            keywords: "height virtual clipboard touch search formula grouping version",
          },
        ],
      },
      {
        href: "/docs/bulk-edit",
        label: "Build your first table",
        icon: "steps",
        sections: [
          {
            id: "step-1-describe-the-columns",
            title: "Step 1: Describe the columns",
            keywords: "tutorial walkthrough editable validate getRowId",
          },
          {
            id: "step-2-render-the-grid",
            title: "Step 2: Render the grid",
            keywords: "errors list GridErrorList paste fix undo redo buttons toolbar",
          },
          { id: "step-3-save-once", title: "Step 3: Save once", keywords: "onSubmit server 422" },
          {
            id: "step-4-check-on-the-server",
            title: "Step 4: Check on the server",
            keywords: "validateAsync unique",
          },
          {
            id: "large-pastes",
            title: "Large pastes",
            keywords: "performance 1,000,000 10,000 rows speed large",
          },
        ],
      },
      {
        href: "/docs/keyboard",
        label: "Keyboard shortcuts",
        icon: "keyboard",
        sections: [
          {
            id: "move-and-select",
            title: "Move and select",
            keywords: "arrow tab enter shift home end page select all",
          },
          {
            id: "edit",
            title: "Edit",
            keywords: "F2 enter escape space checkbox typing delete backspace",
          },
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
    ],
  },
  {
    title: "Columns and cells",
    pages: [
      {
        href: "/docs/columns",
        label: "Columns",
        icon: "columns",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "example demo try" },
          {
            id: "widths",
            title: "Widths",
            keywords: "resize width minWidth maxWidth columnSizing fit to content autosize",
          },
          { id: "pinning", title: "Pinning", keywords: "freeze sticky columnPinning left right" },
          { id: "order", title: "Order", keywords: "reorder move drag columnOrder" },
          {
            id: "hiding",
            title: "Hiding",
            keywords: "hide show columnVisibility hideable checklist",
          },
          {
            id: "options",
            title: "Options",
            keywords: "width minWidth pinnable sortable filterable",
          },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords:
              "column menu dots header groups wide grids columnVirtualization columnOverscan keep the layout save state",
          },
        ],
      },
      {
        href: "/docs/cell-types",
        label: "Cell types",
        icon: "types",
        sections: [
          {
            id: "settings",
            title: "Settings",
            keywords:
              "text long text longtext number select multi-select multiselect tags checkbox date datetime time duration phone rating person file link url email editor options searchable currency percent upload image picture attachment avatar maxSize accept thumbnail switch bar unit maxLength min max country",
          },
          {
            id: "what-a-paste-reads",
            title: "What a paste reads",
            keywords: "dateOrder dmy mdy ambiguous currency symbol locale separator percent phone",
          },
          {
            id: "several-types-in-one-table",
            title: "Several types in one table",
            keywords: "example gallery choice label value space toggle",
          },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "paste cut csv import stored value yes no true false required upload files",
          },
        ],
      },
      {
        href: "/docs/custom-cells",
        label: "Custom cells",
        icon: "custom",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "cell renderEditor commit" },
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
          { id: "options", title: "Options", keywords: "cell renderEditor editable validate" },
          { id: "good-to-know", title: "Good to know", keywords: "context fields shortcuts" },
        ],
      },
    ],
  },
  {
    title: "Edit",
    pages: [
      {
        href: "/docs/editing",
        label: "Editing",
        icon: "edit",
        sections: [
          {
            id: "how-to-use-it",
            title: "How to use it",
            keywords: "editable editor onSubmit save",
          },
          {
            id: "column-editors",
            title: "Column editors",
            keywords: "editable text number select checkbox F2 double-click typing touch",
          },
          {
            id: "commit-and-cancel",
            title: "Commit and cancel",
            keywords: "enter escape tab blur save onSubmit",
          },
          {
            id: "lock-some-rows",
            title: "Lock some rows",
            keywords: "editable function row read-only closed permission",
          },
          {
            id: "options",
            title: "Options",
            keywords: "editable editor validate actions renderActions",
          },
          { id: "good-to-know", title: "Good to know" },
        ],
      },
      {
        href: "/docs/selection-clipboard",
        label: "Copy, paste and selection",
        icon: "select",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "clipboard excel" },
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
            id: "paste-from-excel",
            title: "Paste from Excel",
            keywords: "messy spreadsheet",
          },
          {
            id: "read-the-state-in-your-app",
            title: "Read the state in your app",
            keywords: "activeCell cellSelection controlled",
          },
          { id: "options", title: "Options", keywords: "activeCell cellSelection" },
          { id: "good-to-know", title: "Good to know", keywords: "https clipboard rules" },
        ],
      },
      {
        href: "/docs/paste-from-excel",
        label: "Paste from Excel",
        icon: "select",
        sections: [
          { id: "try-it", title: "Try it", keywords: "demo messy spreadsheet example" },
          {
            id: "what-gets-cleaned",
            title: "What gets cleaned",
            keywords: "merged cells header row vietnamese locale dong vnd numbers dates trim pasteMerged leading zero",
          },
          {
            id: "when-something-is-wrong",
            title: "When something is wrong",
            keywords: "error result bar next error undo paste",
          },
          { id: "the-code", title: "The code", keywords: "example excel" },
        ],
      },
      {
        href: "/docs/fill-undo",
        label: "Fill and undo",
        icon: "fill",
        sections: [
          { id: "how-to-use-it", title: "How to use it" },
          {
            id: "drag-to-fill",
            title: "Drag to fill",
            keywords: "handle repeat pattern autofill series count",
          },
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
          { id: "options", title: "Options", keywords: "canUndo canRedo" },
          { id: "good-to-know", title: "Good to know" },
        ],
      },
      {
        href: "/docs/rows",
        label: "Add and delete rows",
        icon: "plus",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "createRow" },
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
          { id: "options", title: "Options", keywords: "createRow pasteOverflow rowMenu setRowId" },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords:
              "sort filter errors undo limits drag addRows insertRow duplicateRow deleteRows phone sort filter errors undo limits drag",
          },
        ],
      },
    ],
  },
  {
    title: "Find",
    pages: [
      {
        href: "/docs/sorting-filtering",
        label: "Sort and filter",
        icon: "sort",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "sortable filterable" },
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
            id: "options",
            title: "Options",
            keywords: "sortable filterable filterKind filterChoices manualSorting",
          },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords:
              "row identity getRowId controlled uncontrolled defaultSorting defaultColumnFilters",
          },
        ],
      },
      {
        href: "/docs/find",
        label: "Find and replace",
        icon: "search",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "search ctrl f" },
          {
            id: "move-through-matches",
            title: "Move through matches",
            keywords: "next previous enter escape find bar",
          },
          { id: "replace", title: "Replace", keywords: "replace all" },
          { id: "options", title: "Options", keywords: "find" },
          { id: "good-to-know", title: "Good to know", keywords: "match case whole cell" },
        ],
      },
      {
        href: "/docs/row-selection",
        label: "Select rows",
        icon: "checkbox",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "renderSelectionActions" },
          {
            id: "select-rows",
            title: "Select rows",
            keywords: "checkbox bulk action rowSelection selectableRows renderSelectionActions",
          },
          { id: "options", title: "Options", keywords: "selectableRows rowSelection" },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "totals rowSelection controlled",
          },
        ],
      },
      {
        href: "/docs/totals",
        label: "Totals",
        icon: "score",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "summary" },
          {
            id: "kinds-of-total",
            title: "Kinds of total",
            keywords: "summary sum average min max count footer",
          },
          { id: "your-own-total", title: "Your own total", keywords: "summary function" },
          { id: "options", title: "Options", keywords: "summary format" },
          { id: "good-to-know", title: "Good to know", keywords: "filtered rows server" },
        ],
      },
    ],
  },
  {
    title: "Validate and save",
    pages: [
      {
        href: "/docs/validation",
        label: "Validation",
        icon: "status",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "validate rules required" },
          {
            id: "required-columns",
            title: "Required columns",
            keywords: "required mandatory asterisk star mark empty optional header",
          },
          {
            id: "validation-order",
            title: "Validation order",
            keywords: "validate schema zod error precedence",
          },
          {
            id: "compare-two-cells",
            title: "Compare two cells",
            keywords: "validate row cross-field start end date",
          },
          {
            id: "unique-values",
            title: "Unique values",
            keywords: "unique duplicate within across rows",
          },
          {
            id: "rules-over-all-rows",
            title: "Rules over all rows",
            keywords: "validateRows cross-row total sum",
          },
          {
            id: "check-a-column",
            title: "Check on a server",
            keywords: "validateAsync unique username server async batch abort signal race",
          },
          { id: "options", title: "Options", keywords: "validate schema validateAsync" },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords:
              "paste cut fill server errors source zod built-in defaults number empty editor pending cells isValidating pendingCells failed check",
          },
        ],
      },
      {
        href: "/docs/forms",
        label: "Forms and errors",
        icon: "form",
        sections: [
          {
            id: "how-to-use-it",
            title: "How to use it",
            keywords: "onSubmit useGridForm gridProps",
          },
          {
            id: "changed-cells",
            title: "Changed cells",
            keywords: "changes isDirty diff dirty reset markers useGridForm",
          },
          {
            id: "invalid-values-stay",
            title: "Invalid values stay",
            keywords: "paste fill keep errors",
          },
          {
            id: "the-error-list",
            title: "The error list",
            keywords: "GridErrorList errors goToCell focus scroll",
          },
          {
            id: "submit-all-changes",
            title: "Submit all changes",
            keywords: "onSubmit submit save isSubmitting changedRows server errors reject 422",
          },
          {
            id: "submit-outcomes",
            title: "Submit outcomes",
            keywords: "submitted partial blocked rejected failed busy unchanged status",
          },
          { id: "options", title: "Options", keywords: "actions renderActions initialData limit" },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "reset discard draft goToCell classes renderActions own bar",
          },
        ],
      },
      {
        href: "/docs/saving",
        label: "Saving and drafts",
        icon: "upload",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "persistDraft saved others" },
          {
            id: "save-only-some-rows",
            title: "Save only some rows",
            keywords:
              "partial save saved others errors savedRowIds unsavedRowIds refuse whole row rowErrors",
          },
          {
            id: "keep-a-draft-over-a-reload",
            title: "Keep a draft over a reload",
            keywords: "persistDraft localStorage autosave restore refresh security sign out",
          },
          {
            id: "options",
            title: "Options",
            keywords: "persistDraft version storage onError warnOnLeave",
          },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "restoredDraft warnOnLeave beforeunload close tab outcome partial",
          },
        ],
      },
    ],
  },
  {
    title: "Data",
    pages: [
      {
        href: "/docs/server-data",
        label: "Server data",
        icon: "download",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "useGridServerData getRows" },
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
            keywords: "manualSorting manualFiltering filterChoices react query",
          },
          {
            id: "limits",
            title: "Limits",
            keywords: "select all find export csv ssr rows maximum",
          },
          { id: "options", title: "Options", keywords: "pageSize queryKey refresh retry" },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "conflicts useGridServerData getRows pageSize retry try again",
          },
        ],
      },
      {
        href: "/docs/pagination",
        label: "Pages",
        icon: "book",
        sections: [
          {
            id: "how-to-use-it",
            title: "How to use it",
            keywords: "pagination pager defaultPagination pageSize",
          },
          {
            id: "what-covers-all-pages",
            title: "What covers all pages",
            keywords: "paste undo errors save draft select all pagination",
          },
          {
            id: "your-own-bar",
            title: "Your own bar",
            keywords: "renderPagination onPaginationChange controlled url",
          },
          { id: "options", title: "Options", keywords: "pageSizeOptions rows per page" },
          { id: "good-to-know", title: "Good to know", keywords: "server scroll virtual" },
        ],
      },
      {
        href: "/docs/csv",
        label: "CSV",
        icon: "download",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "exportCsv importCsv" },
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
          {
            id: "options",
            title: "Options",
            keywords: "includeHeader hasHeaderRow parsers columnVisibility",
          },
          { id: "good-to-know", title: "Good to know", keywords: "result errors" },
        ],
      },
    ],
  },
  {
    title: "Look",
    pages: [
      {
        href: "/docs/toolbar",
        label: "Menu bar and menus",
        icon: "sliders",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "toolbar actions bar" },
          {
            id: "choose-the-buttons",
            title: "Choose the buttons",
            keywords: "toolbar list default exportCsv find columns separator",
          },
          {
            id: "add-your-own-button",
            title: "Add your own button",
            keywords: "custom button GridToolbarItem render icon",
          },
          {
            id: "on-a-narrow-grid",
            title: "On a narrow grid",
            keywords: "responsive collapse phone overflow three dots",
          },
          {
            id: "ticked-rows",
            title: "Ticked rows",
            keywords: "bulk delete duplicate renderSelectionActions selectableRows",
          },
          {
            id: "right-click-menu",
            title: "Right-click menu",
            keywords: "context menu rowMenu copy paste insert delete row",
          },
          {
            id: "with-your-own-form",
            title: "With your own form",
            keywords: "useGridForm gridProps",
          },
          { id: "options", title: "Options", keywords: "toolbar rowMenu renderActions actions" },
          { id: "good-to-know", title: "Good to know" },
        ],
      },
      {
        href: "/docs/sizing",
        label: "Size and scrolling",
        icon: "rows",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "height" },
          { id: "height", title: "Height", keywords: "height vh percent container 400" },
          {
            id: "rows",
            title: "Rows",
            keywords: "virtualization overscan rowHeight 1,000,000 large performance",
          },
          {
            id: "long-sorts-and-pastes",
            title: "Long sorts and pastes",
            keywords: "busy cancel progress percent slices large paste sort",
          },
          {
            id: "loading-and-empty",
            title: "Loading and empty",
            keywords: "loading skeleton placeholder emptyState no data",
          },
          { id: "server-rendering", title: "Server rendering", keywords: "ssr hydration next.js" },
          {
            id: "options",
            title: "Options",
            keywords: "height rowHeight overscan loading emptyState",
          },
          { id: "good-to-know", title: "Good to know" },
        ],
      },
      {
        href: "/docs/theming",
        label: "Theming",
        icon: "theme",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "css stylesheet tokens" },
          {
            id: "light-and-dark-mode",
            title: "Light and dark mode",
            keywords: "dark light mode theme prefers-color-scheme night toggle",
          },
          {
            id: "high-contrast",
            title: "High contrast",
            keywords: "contrast accessibility wcag a11y example theme css ratios",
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
          { id: "options", title: "Options", keywords: "className data-gridly-theme" },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "shadcn class names",
          },
        ],
      },
      {
        href: "/docs/translation",
        label: "Translation",
        icon: "language",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "labels vietnamese" },
          {
            id: "the-groups",
            title: "The groups",
            keywords:
              "labels i18n localization language defaultLabels menu filter find form rows errors cells",
          },
          {
            id: "dates-and-amounts",
            title: "Dates and amounts",
            keywords: "locale currency separator format",
          },
          { id: "options", title: "Options", keywords: "labels locale dateOrder" },
          { id: "good-to-know", title: "Good to know", keywords: "limits browser date field csv" },
        ],
      },
      {
        href: "/docs/accessibility",
        label: "Accessibility",
        icon: "person",
        sections: [
          { id: "how-to-use-it", title: "How to use it", keywords: "aria-label" },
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
          { id: "options", title: "Options", keywords: "aria-label" },
          {
            id: "good-to-know",
            title: "Good to know",
            keywords: "announced label",
          },
        ],
      },
    ],
  },
  {
    title: "Reference",
    pages: [
      {
        href: "/docs/api",
        label: "API",
        icon: "code",
        sections: [
          {
            id: "props",
            title: "Grid props",
            keywords: gridProps.map(([name]) => name).join(" "),
          },
          {
            id: "columns",
            title: "Column definition",
            keywords: `GridColumnDef ${columnProps.map(([name]) => name).join(" ")}`,
          },
          {
            id: "contexts",
            title: "Renderer and editor contexts",
            keywords: "GridCellContext GridEditorContext",
          },
          { id: "state-types", title: "State types", keywords: "GridSortingState CellAddress" },
          {
            id: "csv",
            title: "CSV helpers",
            keywords: "exportCsv importCsv csvParsers columnVisibility",
          },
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
          { id: "exports", title: "Exported types", keywords: `typescript ${exportedTypes.join(" ")}` },
          {
            id: "core",
            title: "Core package",
            keywords: "gridly-core headless parseTsv parseCsv TransactionHistory applyBatch",
          },
          { id: "styling", title: "Styling", keywords: "class token css variable" },
        ],
      },
      {
        href: "/docs/controlled-state",
        label: "Controlled state",
        icon: "state",
        sections: [
          {
            id: "how-to-use-it",
            title: "How to use it",
            keywords: "demo example useState controlled uncontrolled default",
          },
          {
            id: "who-owns-the-state",
            title: "Who owns the state",
            keywords: "controlled uncontrolled on change callback",
          },
          {
            id: "options",
            title: "Options",
            keywords:
              "activeCell cellSelection rowSelection pagination sorting columnFilters columnSizing columnPinning columnOrder columnVisibility",
          },
          { id: "good-to-know", title: "Good to know", keywords: "reset null reject key data" },
        ],
      },
      {
        href: "/docs/performance",
        label: "Performance",
        icon: "score",
        sections: [
          {
            id: "before-and-after",
            title: "Before and after",
            keywords:
              "1,000,000 100,000 10,000 rows benchmark speed fast slow open sort filter edit paste undo find scroll FPS memory virtualization",
          },
          {
            id: "a-smaller-download",
            title: "A smaller download",
            keywords: "bundle size gzip kB",
          },
          {
            id: "where-ag-grid-is-still-ahead",
            title: "Where AG Grid is still ahead",
            keywords: "compare slower",
          },
          {
            id: "try-it-yourself",
            title: "Try it yourself",
            keywords: "playground measure report pnpm bench method",
          },
        ],
      },
      {
        href: "/docs/compare",
        label: "Compare",
        icon: "select",
        sections: [
          {
            id: "feature-by-feature",
            title: "Feature by feature",
            keywords:
              "choose alternative dice ui gridcn ag grid community enterprise react-datasheet-grid handsontable tanstack table licence license",
          },
          { id: "how-we-checked", title: "How we checked", keywords: "sources date limitations" },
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
