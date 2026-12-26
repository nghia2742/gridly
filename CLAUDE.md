# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md above holds the workflow rules and the map of topic-specific rule files in `docs/agents/`. This file covers commands and how the code fits together.

## Commands

Node >= 22, pnpm 10.34.10 (`corepack enable pnpm` if it is missing). Run everything from the repo root; some tests resolve files from `process.cwd()`.

```bash
pnpm install
pnpm lint
pnpm typecheck                      # builds packages first
pnpm test                           # builds packages first, then vitest run
pnpm build
pnpm e2e                            # real-browser journeys; needs pnpm build first and Chromium (see docs/agents/testing.md)
pnpm bench                          # stress benchmark up to 1,000,000 rows, not in CI; see bench/README.md
pnpm bench:size                     # bundle size; limits are in tests/size-budget.test.ts
pnpm consumer                       # packs the packages, npm-installs them into a temp project, compiles, SSR-renders and hydrates; needs network (docs/API.md section 38)
pnpm demo:video                     # records docs/assets/gridly-demo.webm from the built playground; needs pnpm build first
pnpm format:check                   # not run by CI; skips docs/, backlogs/ and AGENTS.md
pnpm --filter playground dev        # Builds packages, then starts the Next.js playground

# Single test file / single test
pnpm vitest run packages/react/src/components/Grid.sort.test.tsx
pnpm vitest run packages/react/src/components/Grid.sort.test.tsx -t "part of test name"

# Rebuild the libraries only
pnpm --filter "./packages/*" run build
```

**Packages resolve each other through `dist/`, not `src/`.** Running `vitest` directly skips the build, so after changing `packages/core`, rebuild before running `packages/react` tests; after changing either, rebuild before running playground tests or checking the change in a running dev server (`pnpm --filter playground dev` builds them once, at startup). The exception is `@niano/gridly-themes/styles.css`, which is served from `src/`.

## Architecture

Dependency direction: `apps/playground` → `@niano/gridly` → `@niano/gridly-core`. `@niano/gridly-themes` is standalone CSS. The three packages are published to npm (from 0.1.0); the root and the playground are private.

### Edits and data flow

`data` is always consumer-owned. The public `Grid` (`components/Grid.tsx`) picks its mode from its columns: read-only with no `editable` column, a form (it runs `useGridForm` itself and takes `onSubmit`) with one, and a form you run yourself when given `useGridForm`'s `gridProps`. The engine is `GridCore` (`components/GridCore.tsx`), internal: every edit builds a new array and calls `onDataChange(nextData)`, which the form supplies; without a form binding it is read-only. Engine tests that edit use `EditGrid` (`packages/react/src/testing/editGrid.tsx`), which runs it inside a real `useGridForm`; read-only tests import `GridCore`. See `docs/API.md` section 36.

Every edit goes through `writeEdits` in `packages/react/src/components/GridCore.tsx`. It applies the edits all-or-nothing with `writeCells` (`packages/react/src/data/writeCells.ts`, built on core's `applyBatch`), records one undo step and calls `onDataChange`. Put new commit behavior there, and send any new kind of edit through it.

`writeEdits` does not validate; each caller prepares its values first, so a change to validation or conversion has to cover all of them:

- Editor commit: `commitEditor` in `GridCore.tsx`. Custom editors (`renderEditor`) validate in `commitCustomEditor` first; the built-in `EditorCell` validates itself.
- Cut: `cutSelection` in `packages/react/src/clipboard/clipboard.ts` writes the empty value of each cell type.
- Paste: `pasteTsv` in `packages/react/src/clipboard/paste.ts` converts text with `prepareCellValue`.
- Drag to fill: `fillCells` in `packages/react/src/fill/fillCells.ts` copies values unchanged, or counts on when it finds a series.
- Delete and Backspace: `clearEdits` in `packages/react/src/clipboard/clipboard.ts` writes the same empty values as cut.
- Replace: `packages/react/src/find/` reads the new text like a paste.

All but the editor skip locked cells (`isCellEditable`) and keep invalid values; the form reports them as cell errors.

What a cell type stores, shows, reads, copies and compares is one definition in `packages/react/src/cellTypes/`. Put type behavior there instead of branching on `editor`. Rows are added and deleted by the form (`useGridForm.ts`), as transactions with row placements; see `docs/API.md` section 41.

Undo and redo (`stepHistory` in `GridCore.tsx`) use core's `TransactionHistory` and `replayHistory`. They compare the recorded values with the current `data` first, because `reset` or a new `data` array may have replaced the rows, and they do not validate again. See `docs/API.md` section 27.

A column's data field is always `accessorKey ?? id`. Validation precedence is `validate`, then `schema` (Zod), then the default for the editor kind.

Rows and cells are memoised (`components/GridRow.tsx`, `GridCell.tsx`). A cell shows only what its props say, and its handlers read the last render through `RowApi` (`components/rowTypes.ts`). Anything new that changes how a cell looks has to reach it as a prop, a flag or part of `RowShape`.

### Grid state

- Sorting, column filters, column widths, pinned columns, column order, cell selection, row selection and active cell all go through `useControllableState` (`packages/react/src/state/`), which gives each a single owner: the consumer's prop when defined, otherwise internal state. Use it for any new controllable state.
- Sorting, filtering, pages and cell selection are Gridly's own row model (`packages/react/src/rowModel/`). Column widths are Gridly's own (`packages/react/src/columns/layout.ts`). Active cell is Gridly's own (`packages/react/src/focus/`). The open editor is local state in `Grid`. Active cell, selection and editing are deliberately independent.
- Rows and columns are windowed by `packages/react/src/virtual/`, from the final sorted and filtered row model, with spacer rows above and below. Measured row heights belong to rows and follow them through a sort.
- Consumers see the `Grid*` types in `packages/react/src/components/types.ts`.
- Grid shortcuts ignore IME composition, text inputs and anything inside `[data-gridly-editor]`. Keep those guards when adding shortcuts.

## Testing

- Vitest defaults to the `node` environment. Component tests need `// @vitest-environment jsdom` as the first line.
- jsdom has no layout, so most tests rendering `Grid` stub `clientHeight`/`clientWidth` on `HTMLElement.prototype` to make the virtualizer render rows.
- `tests/themes-contract.test.ts` requires every `--gridly-*` token to have a default in the `:where(:root)` block of `packages/themes/src/styles.css` and to be documented in `docs/API.md`. It also checks a hard-coded list of semantic classes; add new classes there.
- `tests/ci-contract.test.ts` asserts on the contents of `.github/workflows/ci.yml`.
- `tests/size-budget.test.ts` limits the bundle and packed sizes. Raise a limit only on purpose.
- `scripts/build-package.mjs` builds core and react: no source maps, no comments in the JavaScript, declarations only for what `index.d.ts` reaches.
- `tests/package-contract.test.ts` checks what the packages ship and export (`files`, `exports`, peers, declared imports in `dist/`, a strict ESM consumer resolving the types). It needs the packages built; `pnpm test` does that. See `docs/API.md` section 37.
- Playwright journeys live in `e2e/` and run against the built playground (`playwright.config.ts` starts `next start` on port 3100). `pnpm build` first, then `pnpm e2e`. Vitest excludes `e2e/`. See `docs/agents/testing.md` for browser limits.
