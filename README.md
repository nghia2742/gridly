# Gridly

**A typed React data grid that edits like a spreadsheet.** Paste from Excel, drag to fill, validate, undo, save.

[![npm](https://img.shields.io/npm/v/@niano/gridly?label=npm)](https://www.npmjs.com/package/@niano/gridly)
[![CI](https://github.com/nghia2742/gridly/actions/workflows/ci.yml/badge.svg)](https://github.com/nghia2742/gridly/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/nghia2742/gridly?style=flat)](https://github.com/nghia2742/gridly/stargazers)

[![Gridly demo: add a row and type in it, drag to fill dates, paste a block with two bad values and fix them from the error list, then save and see one row refused by the server](docs/assets/gridly-demo.gif)](docs/assets/gridly-demo.mp4)

**[Try it live](https://gridly-beta.vercel.app/playground)** · **[Docs](https://gridly-beta.vercel.app/docs)** · **[StackBlitz](https://stackblitz.com/github/nghia2742/gridly/tree/main/examples/stackblitz?file=src/App.tsx)** · **[Full video](docs/assets/gridly-demo.mp4)** (3:57)

## Quick start

```bash
npm install @niano/gridly @niano/gridly-themes
```

```tsx
"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";

type Member = { id: string; name: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function MembersGrid({ members }: { members: Member[] }) {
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

Edits stay a draft until the user saves. Your `data` is never changed.

## What you get

[![A Gridly table with its menu bar, two changed cells, one invalid email listed as an error, and the right-click menu open on a cell](docs/assets/readme-grid.png)](https://gridly-beta.vercel.app/playground)

- **Spreadsheet editing:** copy, paste, fill, undo, find and replace
- **Validation:** Zod or a function, unique values, an error list
- **Ten cell types**, or your own
- **Columns:** sort, filter, resize, pin, reorder, group
- **Data:** add and delete rows, pages, CSV, rows from a server
- **Look:** light, dark, shadcn/ui, or [your own theme](https://gridly-beta.vercel.app/themes), no Tailwind needed

## Fast at 1,000,000 rows

|                 | Gridly 0.4.0 | AG Grid Community |
| --------------- | ------------ | ----------------- |
| Open the table  | 77 ms        | 1.2 s             |
| Edit a cell     | 23 ms        | 24 ms             |
| Sort by text    | 1.3 s        | 4.8 s             |
| Filter          | 103 ms       | 451 ms            |
| Download (gzip) | 78 kB        | 297 kB            |

Medians from one computer. AG Grid is a little faster at single edits in smaller tables. [See every number](https://gridly-beta.vercel.app/docs/performance).

## Supported environments

React 18 or 19, ESM only, current browsers, server rendering. Gridly is 0.x: a minor version can change the API, so read the [changelog](CHANGELOG.md).

## Known limitations

- No row grouping, formulas, moving rows by dragging, or time zones in date cells.
- Find and filters cover only the loaded rows, unless [your server filters](https://gridly-beta.vercel.app/docs/server-data).
- Copy and cut work best on HTTPS or `localhost`.
- Not tested on real touch devices, real Safari or with a real IME.

## Documentation

[Guides](https://gridly-beta.vercel.app/docs) · [API](https://gridly-beta.vercel.app/docs/api) · [Keyboard](https://gridly-beta.vercel.app/docs/keyboard) · [Compare with other grids](https://gridly-beta.vercel.app/docs/compare) · [Roadmap](docs/ROADMAP.md)

## Community

[Ask or share an idea](https://github.com/nghia2742/gridly/discussions) · [Report a bug](https://github.com/nghia2742/gridly/issues) · [Contribute](CONTRIBUTING.md) · [Security](SECURITY.md)

[MIT](LICENSE) © 2026 Noah
