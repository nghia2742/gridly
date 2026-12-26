# @niano/gridly-core

The framework-independent engine of [Gridly](https://www.npmjs.com/package/@niano/gridly): immutable cell updates, adding and deleting rows, undo and redo history, cell ranges, and TSV and CSV parsing. It has no dependencies.

**Building a React grid? Install [`@niano/gridly`](https://www.npmjs.com/package/@niano/gridly) instead.** It brings this package with it. Use `@niano/gridly-core` directly only when you need the data logic without the UI.

## Install

```bash
npm install @niano/gridly-core
```

## Example

Change two cells in one step, then undo both:

```ts
import { applyBatch, TransactionHistory, type GridRow } from "@niano/gridly-core";

type Member = { name: string; score: number };

const columns = [{ id: "name" }, { id: "score" }];
const rows: GridRow<Member>[] = [
  { id: "1", data: { name: "Ada", score: 92 } },
  { id: "2", data: { name: "Linus", score: 87 } },
];

const history = new TransactionHistory<Member>();
const result = applyBatch(
  rows,
  [
    { rowId: "1", columnId: "score", value: 95 },
    { rowId: "2", columnId: "score", value: 90 },
  ],
  columns,
);

if (result.status === "applied") {
  history.commit(result.transaction);
  console.log(result.rows[0]?.data.score); // 95; `rows` itself is unchanged

  const undone = history.undo(result.rows, columns);
  console.log(undone?.rows[0]?.data.score); // 92
}
```

A batch is all-or-nothing: if one edit names an unknown row or column, `status` is `"rejected"` and nothing is written.

The package is ESM only and includes TypeScript declarations.

## Links

[Documentation](https://gridly-beta.vercel.app/docs) · [GitHub](https://github.com/nghia2742/gridly) · [Changelog](https://gridly-beta.vercel.app/changelog) · [Issues](https://github.com/nghia2742/gridly/issues)

## License

[MIT](https://github.com/nghia2742/gridly/blob/main/LICENSE)
