# Gridly

**A typed React data grid that edits like a spreadsheet.** Select, paste, fill, validate and undo. Tested with up to 1,000,000 rows.

[![npm](https://img.shields.io/npm/v/@niano/gridly?label=npm)](https://www.npmjs.com/package/@niano/gridly)
[![npm downloads](https://img.shields.io/npm/dm/@niano/gridly)](https://www.npmjs.com/package/@niano/gridly)
[![types: TypeScript](https://img.shields.io/badge/types-TypeScript-3178c6.svg)](https://www.typescriptlang.org/)
[![CI](https://github.com/nghia2742/gridly/actions/workflows/ci.yml/badge.svg)](https://github.com/nghia2742/gridly/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/nghia2742/gridly?style=flat)](https://github.com/nghia2742/gridly/stargazers)

![The Gridly home page: "A React grid you can edit", beside a checklist of its features](docs/assets/readme-hero.png)

**[Try it live](https://gridly-beta.vercel.app/playground)** · **[Preview (develop)](https://gridly-git-develop-nghia2742s-projects.vercel.app/playground)** · **[Documentation](https://gridly-beta.vercel.app/docs)** · **[Compare with other grids](https://gridly-beta.vercel.app/docs/compare)**

[![Gridly demo: add a row and type in it, drag to fill dates, paste a block with two bad values and fix them from the error list, then save and see one row refused by the server](docs/assets/gridly-demo.gif)](docs/assets/gridly-demo.mp4)

▶ **[Watch the full demo](docs/assets/gridly-demo.mp4)** (3:57, with sound): filters, sorting and pages, column menus, ten cell types, adding rows, paste and validation, fill, find and replace, saving and drafts, CSV, server data, themes, the keyboard and the code.

> **Status: 0.x.** Gridly is in early development. Until 1.0, a minor version (0.1 → 0.2) can change the API; see the [changelog](CHANGELOG.md).

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/nghia2742/gridly/tree/main/examples/stackblitz?file=src/App.tsx)

## New in 0.3.0

The whole table is now a form: a menu bar, a right-click menu, and rows you can add and delete.

[![A Gridly table with its menu bar, two changed cells, one invalid email listed as an error, and the right-click menu open on a cell](docs/assets/readme-grid.png)](https://gridly-beta.vercel.app/playground)

| New                                                                                                                                                                               | What you get                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Menu bar and right-click menu](https://gridly-beta.vercel.app/docs/toolbar)                                                                                                      | Undo, add row, find, columns and save above the grid; cut, copy, paste and row actions on a cell |
| [Add and delete rows](https://gridly-beta.vercel.app/docs/rows)                                                                                                                   | Insert, duplicate and delete, also by pasting past the last row. Part of the same draft          |
| [Six more cell types](https://gridly-beta.vercel.app/docs/cell-types)                                                                                                             | Date, date and time, long text, link, email and multi-select, plus currency and percent          |
| [Find and replace](https://gridly-beta.vercel.app/docs/find), [filters by type](https://gridly-beta.vercel.app/docs/sorting-filtering)                                            | Ctrl/Cmd+F, conditions for text, numbers and dates, sort by several columns                      |
| [Row selection](https://gridly-beta.vercel.app/docs/row-selection), [totals](https://gridly-beta.vercel.app/docs/totals), [pages](https://gridly-beta.vercel.app/docs/pagination) | Bulk actions, a sum or average at the bottom, and one draft over all pages                       |
| [Saving](https://gridly-beta.vercel.app/docs/saving) and [server data](https://gridly-beta.vercel.app/docs/server-data)                                                           | Save some rows and refuse others, keep a draft over a reload, load rows as the user scrolls      |
| React 18 and [your language](https://gridly-beta.vercel.app/docs/translation)                                                                                                     | Works with React 18 and 19, and every text can be replaced                                       |

Upgrading from 0.2.0? A few defaults changed, such as Tab moving to the next cell. Read [what to check](https://gridly-beta.vercel.app/changelog#v0.3.0).

## Why Gridly

Most React grids sit at one of two extremes. Headless libraries such as TanStack Table leave editing, clipboard and validation for you to build. Full suites bring them, but some spreadsheet features (range selection, fill handle) are paid add-ons in AG Grid.

Gridly sits in the middle: an MIT-licensed grid that already behaves like a spreadsheet and treats edits as a form.

- **You own the data.** Gridly never mutates your rows; edits stay a draft until `onSubmit`.
- **Spreadsheet muscle memory.** Paste a block from Excel, drag to fill, undo any of it.
- **Typed end to end.** Columns, cells and editors are checked against your row type.
- **Small surface.** One `Grid` component and one optional stylesheet, no Tailwind.

Gridly is young (0.x) and lacks features a mature suite has; read [Known limitations](#known-limitations) and the [comparison with other grids](https://gridly-beta.vercel.app/docs/compare) before you choose it.

## Features

- **Typed columns.** `GridColumnDef<TData>` checks your columns and cell renderers against your row type.
- **Validation before your data changes.** A function, a Zod schema or the editor's own rules, plus async checks per column, `unique` columns and rules over all rows.
- **Spreadsheet clipboard.** Copy, cut and paste ranges to and from Excel and Google Sheets.
- **Drag to fill and undo.** Two or more numbers or dates count on. Every edit, paste and fill is one undo step.
- **Bulk-edit forms.** A grid with an editable column is a form: changes stay a draft, invalid cells are listed, and `onSubmit` gets every change at once.
- **A menu bar and a right-click menu.** Undo, add row, find, columns and save above the grid, fitted to its width; choose the buttons or add your own.
- **Add and delete rows.** From the menu bar, the right-click menu, your own button, or by pasting past the last row. New and deleted rows are part of the same draft.
- **Sorting, filters and find.** Sort by several columns, filter by text, number, date or a checklist, and find and replace with Ctrl/Cmd+F.
- **Column menus.** Resize, fit, pin, reorder and group columns; wide grids mount only the columns in view.
- **Row selection and totals.** A checkbox per row for bulk actions, and a sum, average or count at the bottom.
- **Pages.** Split the rows into pages. Changes and errors on every page stay in one draft, and a long paste continues on the next page.
- **Saving that survives real life.** Save some rows and refuse others, keep unsaved changes over a reload, and warn before the page is left.
- **Rows from a server.** `useGridServerData` loads rows as the user scrolls, while your server sorts and filters.
- **CSV import and export.** Typed import with per-column parsers.
- **Hide and show columns** from the column menu or your own state.
- **Ten cell types.** Text, long text, number (also currency and percent), date, date and time, select with search, multi-select, checkbox, link and email, or your own.
- **Your language.** Every text of the grid can be replaced with `labels`.
- **Touch and IME.** Tap, long-press selection and composed input, tested by emulation only.
- **1,000,000 rows.** Rows are virtualized, and a browser test edits and scrolls a million of them. Speed depends on your machine and columns; see [the benchmark results](docs/performance.md).
- **Any height.** Set `height` to a number of pixels or a CSS length such as `"60vh"`; the default is 400 px.
- **Keyboard and screen readers.** Arrow keys, Enter, F2, Escape and clipboard shortcuts, with grid semantics.
- **Theming without Tailwind.** One optional stylesheet with `--gridly-*` CSS variables, semantic class names, and a light and a dark theme. Make your own in the [Theme builder](https://gridly-beta.vercel.app/themes). On shadcn/ui, a second stylesheet takes your app's colors.

## Quick start

Gridly needs React 18 or 19. Install it with the optional stylesheet:

```bash
npm install @niano/gridly @niano/gridly-themes
```

`@niano/gridly` brings `@niano/gridly-core` with it and nothing else; `zod` is an optional peer dependency (3.25 or 4) for `schema`; `react` and `react-dom` come from your app.

Pass your rows, your columns, and a function that returns a stable ID for a row:

```tsx
"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";

type Member = { id: string; name: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function MembersGrid({ initialMembers }: { initialMembers: Member[] }) {
  return (
    <Grid
      data={initialMembers}
      columns={columns}
      getRowId={(row) => row.id}
      onSubmit={({ changedRows }) => saveMembers(changedRows)}
    />
  );
}
```

- A column reads the field named by its `id`; set `accessorKey` when the field has another name.
- Because a column is `editable`, the grid is a form: edits stay a draft until the user saves, and Gridly never changes the rows you pass in. Without an editable column it is a read-only table.
- The stylesheet is optional. Without it the grid works but has almost no styling.
- In Next.js, render the grid from a `"use client"` file, because some of its props are functions.

## Documentation

The documentation site is live at <https://gridly-beta.vercel.app>. It is the playground app in this repository, deployed on Vercel from `main`. To run it locally:

```bash
corepack enable pnpm
pnpm install
pnpm --filter playground dev
```

You need Node 22 or later. `corepack enable pnpm` installs the pnpm version the repository pins; if it fails with `EPERM` (on Windows it writes to the Node.js folder), run it from an administrator terminal or install pnpm with `npm install -g pnpm@10`.

Then open <http://localhost:3000>. The site has:

- `/docs`: getting started, and guides to editing and validation, cell types, adding and deleting rows, the menu bar, selection and clipboard, fill and undo, columns, sorting, filtering and find, row selection and totals, pages, custom cells and editors, bulk-edit forms, saving, server data, CSV, controlled state, sizing, touch and accessibility, translation, and theming.
- `/docs/keyboard`: every keyboard shortcut.
- `/docs/compare`: a feature table of Gridly against Dice UI, gridcn, AG Grid Community, AG Grid Enterprise and react-datasheet-grid, and when to choose each.
- `/docs/api`: the API reference.
- `/playground`: every feature in one grid, with 100 to 1,000,000 rows.
- `/themes`: the Theme builder.
- `/changelog`: what each release contains.

In the repository:

- [`docs/API.md`](docs/API.md): the full public API contract.
- [`docs/performance.md`](docs/performance.md): benchmark results up to 1,000,000 rows, next to the last release and AG Grid Community.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): what is done and what comes next.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): how the packages fit together.
- [`CHANGELOG.md`](CHANGELOG.md): what each release contains.
- [`docs/RELEASE.md`](docs/RELEASE.md): the release checklist.

## Packages

| Package                | What it is                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `@niano/gridly`        | The `Grid` component, `useGridForm`, `useGridServerData`, `GridErrorList` and CSV helpers |
| `@niano/gridly-core`   | Framework-independent data, selection, clipboard and history logic                        |
| `@niano/gridly-themes` | The optional default stylesheet, and one for shadcn/ui apps                               |

The packages are ESM only, and `react` and `react-dom` are peer dependencies.

## Supported environments

| What              | Supported                                                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React             | 18 or 19 (`react` and `react-dom` `^18.0.0 \|\| ^19.0.0`, as peer dependencies)                                                                                                  |
| Modules           | ESM only; `require()` does not work. TypeScript resolves the types with `moduleResolution` `Bundler` or `NodeNext`                                                               |
| Server rendering  | Renders on the server and hydrates; interaction starts after hydration ([`docs/API.md` §38](docs/API.md#38-installing-outside-the-monorepo-ssr-and-import-constraints-grid-029)) |
| Browsers          | Current evergreen browsers. The end-to-end tests run in Chromium, Firefox and WebKit; see [Known limitations](#known-limitations) for what they skip                             |
| Developing Gridly | Node 22 or later, pnpm 10                                                                                                                                                        |

## Known limitations

- **Copy and cut need the Clipboard API** (HTTPS or `localhost`), with a `document.execCommand("copy")` fallback. Paste uses the browser `paste` event and has no such limit.
- **Columns are virtualized only past a threshold.** Column virtualization turns on automatically from 30 shown columns (`columnVirtualization`, `columnOverscan`); see `docs/API.md` section 14.
- **Not built in:** row grouping, formulas, moving rows by dragging, and time zones in date cells. Use a custom editor for a type that is missing.
- **Search covers what is loaded.** Find looks at the rows in `data`, and so do the filters, unless your server filters with `useGridServerData`; see `docs/API.md` section 50. There is no filter over all columns at once.
- **Zod is optional.** Install `zod` (3.25 or 4) only if you use `schema`.
- **Test coverage:** automated end-to-end tests run in Chromium, Firefox and WebKit (Playwright's builds, not Safari). Paste through the browser's `paste` event is covered on all three; copy, cut and Ctrl/Cmd+V against the real clipboard on Chromium only. Touch and IME are covered by Chromium emulation only, not real devices or input methods. Not covered by automation: pasting from a real spreadsheet application, real touch devices and IME, and real Safari. A manual checklist is in [`docs/agents/testing.md`](docs/agents/testing.md).

## Community

- **Questions and ideas:** [start a discussion](https://github.com/nghia2742/gridly/discussions). A bug or a clear feature request goes in an [issue](https://github.com/nghia2742/gridly/issues).
- **Using Gridly?** Share it under [Show and tell](https://github.com/nghia2742/gridly/discussions/categories/show-and-tell); we would like to link real examples here.
- **Want to help?** Issues labelled [good first issue](https://github.com/nghia2742/gridly/labels/good%20first%20issue) are small and well scoped.
- **Like it?** A [GitHub star](https://github.com/nghia2742/gridly) helps other developers find it.

## Contributing

Issues and pull requests are welcome. [`CONTRIBUTING.md`](CONTRIBUTING.md) covers the setup, scripts, tests and pull request workflow. To report a security problem, see [`SECURITY.md`](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Noah
