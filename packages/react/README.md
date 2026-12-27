# Gridly

**A typed React data grid that edits like a spreadsheet.** Select, paste, fill, validate and undo. Tested with up to 1,000,000 rows.

[![npm](https://img.shields.io/npm/v/@niano/gridly?label=npm)](https://www.npmjs.com/package/@niano/gridly)
[![types: TypeScript](https://img.shields.io/badge/types-TypeScript-3178c6.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/nghia2742/gridly/blob/main/LICENSE)

[![The Gridly home page: "A React grid you can edit", beside a checklist of its features](https://raw.githubusercontent.com/nghia2742/gridly/main/docs/assets/readme-hero.png)](https://gridly-beta.vercel.app/playground)

[![Gridly demo: add a row and type in it, drag to fill dates, paste a block with two bad values and fix them from the error list, then save and see one row refused by the server](https://raw.githubusercontent.com/nghia2742/gridly/main/docs/assets/gridly-demo.gif)](https://github.com/nghia2742/gridly/blob/main/docs/assets/gridly-demo.mp4)

**[Watch the full demo](https://github.com/nghia2742/gridly/blob/main/docs/assets/gridly-demo.mp4)** · **[Try it live](https://gridly-beta.vercel.app/playground)** · **[Documentation](https://gridly-beta.vercel.app/docs)** · **[GitHub](https://github.com/nghia2742/gridly)** · **[Changelog](https://gridly-beta.vercel.app/changelog)**

> **Status: 0.x.** Until 1.0, a minor version (0.1 → 0.2) can change the API.

## New in 0.4.0

A new engine: tables open, sort, filter and edit up to 1,000,000 rows.

[![A Gridly table with its menu bar, two changed cells, one invalid email listed as an error, and the right-click menu open on a cell](https://raw.githubusercontent.com/nghia2742/gridly/main/docs/assets/readme-grid.png)](https://gridly-beta.vercel.app/playground)

| With 1,000,000 rows | 0.3.0  | 0.4.0  | AG Grid Community |
| ------------------- | ------ | ------ | ----------------- |
| Open the table      | 3.7 s  | 77 ms  | 1.2 s             |
| Edit a cell         | 4.4 s  | 23 ms  | 24 ms             |
| Sort by text        | 8.3 s  | 1.3 s  | 4.8 s             |
| Filter              | 2.7 s  | 103 ms | 451 ms            |
| Scroll              | 7 FPS  | 60 FPS | 59 FPS            |
| Download (gzip)     | 110 kB | 78 kB  | 297 kB            |

Medians from one computer; yours will differ. AG Grid is still a little faster at single edits in smaller tables. [See every number](https://gridly-beta.vercel.app/docs/performance) or [open 1,000,000 rows](https://gridly-beta.vercel.app/playground?rows=1000000).

**Catch duplicate rows before saving.** One option on a column, and every copy is marked:

```tsx
{ id: "line", header: "Line", editable: true, unique: { within: ["order", "sku"] } }
```

[Unique values and rules over all rows](https://gridly-beta.vercel.app/docs/validation#unique-values) · [CSV import now matches columns by name](https://gridly-beta.vercel.app/docs/csv)

Upgrading from 0.3.0? Only `importCsv` changed. Read [what to check](https://gridly-beta.vercel.app/changelog#v0.4.0).

## Install

Gridly needs React 18 or 19. The stylesheet package is optional; without it the grid works but has almost no styling.

```bash
npm install @niano/gridly @niano/gridly-themes
```

## Quick start

```tsx
"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";

type Member = { id: string; name: string; score: number };

const members: Member[] = [
  { id: "1", name: "Ada", score: 92 },
  { id: "2", name: "Linus", score: 87 },
];

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function MembersGrid() {
  return (
    <Grid
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      onSubmit={({ changedRows }) => console.log(changedRows)}
    />
  );
}
```

- A column reads the field named by its `id`; set `accessorKey` when the field has another name.
- With an `editable` column the grid is a form: edits stay a draft until the user saves, and Gridly never changes the rows you pass in. Without one it is a read-only table.
- Keep `data` in state or outside the component; a new array starts the draft again.
- In Next.js, render the grid from a `"use client"` file, because some of its props are functions.

## Features

- **Spreadsheet editing.** Range selection, copy, cut and paste with Excel and Google Sheets, drag to fill, find and replace, undo and redo.
- **Menus.** A menu bar above the grid and a right-click menu on every cell; choose the buttons or add your own.
- **Rows.** Add, insert, duplicate and delete rows, also by pasting past the last one.
- **Validation.** A function, a Zod schema or async checks per column, `unique` columns and rules over all rows. Invalid cells are kept and listed.
- **Bulk-edit forms.** `onSubmit` gets every change at once; `useGridForm` lets you build your own toolbar. Save some rows and refuse others, and keep a draft over a page reload.
- **Rows from a server.** `useGridServerData` loads rows as the user scrolls, while your server sorts and filters.
- **Columns.** Sort, filter by type, resize, pin, reorder, group and hide, with totals at the bottom.
- **Row selection.** A checkbox per row and a bar for your own bulk actions.
- **Pages.** Optional, with one draft and one save for all pages.
- **Cell types.** Text, long text, number, currency, percent, date, date and time, select, multi-select, checkbox, link and email, or your own.
- **Your language.** Replace any text with `labels`.
- **CSV.** `importCsv` and `exportCsv`.
- **Large data.** Rows are virtualized, and so are columns in wide grids.
- **Theming without Tailwind.** CSS variables, a light and a dark theme, and a stylesheet for shadcn/ui apps.

## Good to know

- ESM only; `require()` does not work.
- `react` and `react-dom` `^18.0.0 || ^19.0.0` are peer dependencies.
- `zod` (3.25 or 4) is an optional peer: install it only if a column uses a Zod `schema`.
- Not built in: row grouping, formulas and moving rows by dragging. See the [known limitations](https://github.com/nghia2742/gridly#known-limitations) and the [comparison with other grids](https://gridly-beta.vercel.app/docs/compare).

## Help

Ask in [Discussions](https://github.com/nghia2742/gridly/discussions) or report a bug in [Issues](https://github.com/nghia2742/gridly/issues).

## License

[MIT](https://github.com/nghia2742/gridly/blob/main/LICENSE)
