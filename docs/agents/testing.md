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

- Journeys are in `e2e/`; `playwright.config.ts` serves the built playground with `next start`. Run `pnpm build`, then `pnpm e2e`. First time on a machine: `pnpm exec playwright install chromium firefox webkit`. CI runs the same in the `e2e` job and keeps traces of failures.
- Playwright is pinned to 1.61.0 so it matches Chromium revision 1228; a newer Playwright needs a newer browser download.
- **Three browsers.** `playwright.config.ts` has `chromium`, `firefox` and `webkit` projects (WebKit is Playwright's build, not Safari). The clipboard journeys grant `clipboard-read` and `clipboard-write`, which Playwright supports only in Chromium. So `clipboard.spec.ts`, `form.spec.ts`, `bulk-edit.spec.ts` and `paste-performance.spec.ts` (every test in them uses the real clipboard through permissions) are ignored on Firefox and WebKit through the `clipboardSpecs` list in the config; all other specs run on all three. A project's `testIgnore` replaces the top-level one, so the list repeats the perf and demo exclusions. A new spec that needs the clipboard must be added to that list. Firefox and WebKit get a 60 s test timeout: on a slow or busy machine they load the 10,000-row page several times slower than Chromium. Run one browser with `pnpm e2e --project=webkit`.
- Chromium on Windows turns line feeds on the clipboard into CRLF. Tests compare normalized text. Gridly itself writes the text from `serializeTsv`.
- `e2e/wide-columns.spec.ts` runs column virtualization on `/playground/wide` (1,000 rows by 120 columns, first and last pinned): few columns mounted, `aria-colcount` and `aria-colindex`, sticky pinned columns while scrolling, keyboard and shift-selection into unmounted columns, a paste event, editing and resizing. It needs no clipboard permission, so it runs on all three browsers.
- `e2e/paste-event.spec.ts` pastes by dispatching a `paste` event with a `DataTransfer` and grants no clipboard permission, so it runs on Chromium, Firefox and WebKit. It is deliberately absent from `clipboardSpecs`.
- Not covered by automation: IME composition (automation cannot drive it), pasting from a real spreadsheet application, touch, copy and cut through the system clipboard in Firefox and WebKit, and real Safari (macOS, iOS) and Firefox on other platforms. Run the manual checklist below before a release.

### Manual browser checklist

Run on the built playground (`pnpm build`, then `pnpm --filter playground exec next start`, open `/playground` and `/docs/bulk-edit`) in Firefox and in Safari on macOS. Note browser and version with the result.

- Copy a range in the grid (Ctrl/Cmd+C) and paste it into a spreadsheet application: rows and columns line up.
- Copy a block from real Microsoft Excel and from Google Sheets, select a cell in the grid, paste (Ctrl/Cmd+V): values land in the right cells, in one undo step; a block with bad values keeps them and lists the errors.
- Cut (Ctrl/Cmd+X) clears the cell and the text pastes elsewhere.
- Paste of a single cell into a multi-cell selection and of a block larger than the grid's remaining rows behaves as in Chromium.
- IME: with a Japanese or Chinese IME, open an editor (F2), compose text, and confirm Enter during composition does not commit or move the active cell; Enter after composition commits.
- Keyboard: arrows, Tab, Shift+arrows, F2, Escape, undo and redo (Cmd+Z, Cmd+Shift+Z on macOS).
- Fill handle drag, column resize and column pinning with the mouse.
- Touch (Safari on iOS or a touch laptop): tap selects a cell, scrolling the grid works, double-tap opens the editor.
- Smooth scrolling through 10,000 rows has no visible blank flashes.
- A drag (fill, selection) needs its target inside the viewport, so those specs set a taller viewport.

### Bulk-edit journeys and paste timing (GRID-038)

- `e2e/bulk-edit.spec.ts` runs the Phase 2 exit criteria on `/docs/bulk-edit`: paste a block with errors, reach each error with Tab and Enter, fix it with F2 and Enter, save with Enter. Only the first click (to put focus in the grid) and the filter setup use the mouse. It also covers an error in a row a filter hides, one undo after a paste, and a server error.
- `e2e/paste-performance.spec.ts` pastes 5,000 cells (1,000 rows by 5 text columns) into the playground's 10,000 rows and fails above 5 s. Measured on 2026-12-21, Chromium 1228 through Playwright 1.61.0, `next start` production build, Intel Core i5-10210U (8 threads, 16 GB), Windows 11, three runs: the pasted values showed after 127 to 149 ms, the change summary updated after 172 to 198 ms, and the longest main-thread task was 54 to 62 ms (one task over 50 ms). With the whole suite running in parallel the same paste took 477 ms and the longest task was 168 ms. That is not a noticeable freeze, so no follow-up issue. Asynchronous email checks start afterwards and are not part of the number. The full 10,000-row report stays with GRID-027.

### Performance benchmark (GRID-027)

- `pnpm perf` (after `pnpm build`) runs the 10,000-row benchmark in `e2e/perf/` and writes `test-results/performance.json`. It also runs the wide-grid benchmark (`e2e/perf/wide-columns.spec.ts`, column virtualization on and off) and writes `test-results/performance-wide.json`. It is not part of `pnpm e2e` or CI. The method, conditions and results are in `docs/performance.md`; do not quote frame rates from it.
