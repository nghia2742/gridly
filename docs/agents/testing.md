# Testing requirements

Read this when adding or changing behavior, writing tests, or evaluating whether a task is ready for review.

## Unit tests

- Data updates and stable row identity.
- Transactions and undo/redo.
- Selection ranges and navigation.
- Clipboard parse/serialize.
- Validation and editor value parsing.

## Integration tests

- Cell editing lifecycle.
- Sorting/filtering with focus and selection.
- Virtualized rendering.
- Custom renderers and editors.
- Controlled/uncontrolled state behavior.

## E2E tests

- Keyboard navigation.
- Copy/paste and multi-cell paste.
- IME composition scenarios where automation permits.
- Validation errors.
- Undo/redo.
- Consumer-style import in the playground.

### Running and limits (GRID-026)

- Journeys are in `e2e/`; `playwright.config.ts` serves the built playground with `next start`. Run `pnpm build`, then `pnpm e2e`. First time on a machine: `pnpm exec playwright install chromium`. CI runs the same in the `e2e` job and keeps traces of failures.
- Playwright is pinned to 1.61.0 so it matches Chromium revision 1228; a newer Playwright needs a newer browser download.
- **Chromium only.** The clipboard journeys grant `clipboard-read` and `clipboard-write`; Firefox and WebKit have no such permission in Playwright, so they are not covered. A real browser asks the user for this permission, which the tests skip.
- Chromium on Windows turns line feeds on the clipboard into CRLF. Tests compare normalized text. Gridly itself writes the text from `serializeTsv`.
- Not covered: IME composition (automation cannot drive it), pasting from a real spreadsheet application, and touch.
- A drag (fill, selection) needs its target inside the viewport, so those specs set a taller viewport.

### Bulk-edit journeys and paste timing (GRID-038)

- `e2e/bulk-edit.spec.ts` runs the Phase 2 exit criteria on `/docs/bulk-edit`: paste a block with errors, reach each error with Tab and Enter, fix it with F2 and Enter, save with Enter. Only the first click (to put focus in the grid) and the filter setup use the mouse. It also covers an error in a row a filter hides, one undo after a paste, and a server error.
- `e2e/paste-performance.spec.ts` pastes 5,000 cells (1,000 rows by 5 text columns) into the playground's 10,000 rows and fails above 5 s. Measured on 2026-12-21, Chromium 1228 through Playwright 1.61.0, `next start` production build, Intel Core i5-10210U (8 threads, 16 GB), Windows 11, three runs: the pasted values showed after 127 to 149 ms, the change summary updated after 172 to 198 ms, and the longest main-thread task was 54 to 62 ms (one task over 50 ms). With the whole suite running in parallel the same paste took 477 ms and the longest task was 168 ms. That is not a noticeable freeze, so no follow-up issue. Asynchronous email checks start afterwards and are not part of the number. The full 10,000-row report stays with GRID-027.

### Performance benchmark (GRID-027)

- `pnpm perf` (after `pnpm build`) runs the 10,000-row benchmark in `e2e/perf/` and writes `test-results/performance.json`. It is not part of `pnpm e2e` or CI. The method, conditions and results are in `docs/performance.md`; do not quote frame rates from it.
