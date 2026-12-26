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

- Journeys are in `e2e/`; `playwright.config.ts` serves the built playground with `next start`. Run `pnpm build`, then `pnpm e2e`. First time on a machine: `pnpm exec playwright install chromium firefox webkit`. CI runs the same in the `e2e` job, one job per browser, and keeps traces of failures. The job runs in Microsoft's Playwright image, which already has the browsers and their system packages.
- Playwright is pinned to 1.61.0 so it matches Chromium revision 1228; a newer Playwright needs a newer browser download and the matching image tag in `ci.yml` (`tests/ci-contract.test.ts` checks that they agree).
- **Three browsers.** `playwright.config.ts` has `chromium`, `firefox` and `webkit` projects (WebKit is Playwright's build, not Safari). The clipboard journeys grant `clipboard-read` and `clipboard-write`, which Playwright supports only in Chromium. So `clipboard.spec.ts`, `core-features.spec.ts`, `choice-editors.spec.ts`, `form.spec.ts`, `bulk-edit.spec.ts`, `bulk-edit-checklist.spec.ts`, `docs-home.spec.ts`, `paste-performance.spec.ts`, `selection-checklist.spec.ts` and `toolbar.spec.ts` (every test in them uses the real clipboard through permissions) are ignored on Firefox and WebKit through the `clipboardSpecs` list in the config; all other specs run on all three. A project's `testIgnore` replaces the top-level one, so the list repeats the perf and demo exclusions. A new spec that needs the clipboard must be added to that list. Firefox and WebKit get a 60 s test timeout: on a slow or busy machine they load the 10,000-row page several times slower than Chromium. Run one browser with `pnpm e2e --project=webkit`.
- Chromium on Windows turns line feeds on the clipboard into CRLF. Tests compare normalized text. Gridly itself writes the text from `serializeTsv`.
- `e2e/wide-columns.spec.ts` runs column virtualization on `/playground?columns=120` (10,000 rows by 120 columns, first pinned, last pinned from its menu): few columns mounted, `aria-colcount` and `aria-colindex`, sticky pinned columns while scrolling, keyboard and shift-selection into unmounted columns, a paste event, editing and resizing. It needs no clipboard permission, so it runs on all three browsers.
- `e2e/large-table.spec.ts` opens `/playground?rows=1000000`, a table taller than browsers lay out: Ctrl+End, an edit and its undo at the last row, wheel distances in the middle and near both ends, the scrollbar, find, drag-selection, the totals row and the pinned column. It needs no clipboard permission.
- `e2e/paste-event.spec.ts` pastes by dispatching a `paste` event with a `DataTransfer` and grants no clipboard permission, so it runs on Chromium, Firefox and WebKit. It is deliberately absent from `clipboardSpecs`.
- `e2e/rows.spec.ts`, `e2e/cell-types.spec.ts`, `e2e/find.spec.ts` and `e2e/row-selection.spec.ts` cover the 0.3.0 journeys on their docs pages: add a row, paste an invalid value, fix it, delete, undo and submit; the row menu by keyboard; pasted dates and amounts; find and replace; ticked rows and totals. They paste with `pasteEvent` from `e2e/helpers.ts`, so they run on all three browsers.
- `e2e/saving.spec.ts` covers a partial save and a draft restored after a reload on `/docs/saving`. `e2e/server-data.spec.ts` scrolls, edits, sorts and submits rows of the pretend server on `/docs/server-data`, and retries a failed request. Both run on all three browsers.
- `e2e/pagination.spec.ts` runs on `/docs/pagination`: a paste over two pages and its undo, edits on two pages saved at once, and going to an error on another page. It pastes with `pasteEvent`, so it runs on all three browsers.
- **React 18.** The `react-18` job in CI installs React and its types at version 18 in place of 19, then type-checks the packages and runs their tests. The rest of CI uses React 19.
- **`e2e/phone.spec.ts` is Chromium only**: it uses `isMobile`. It checks that no page is wider than a phone and that text fields are at least 16 px on touch screens, because Safari on iPhone zooms into smaller ones and stays zoomed. The zoom itself only shows on a real iPhone.
- **Touch and IME specs are Chromium only** (`e2e/touch.spec.ts`, `e2e/ime.spec.ts`, listed in `chromiumOnlySpecs` in the config; Firefox and WebKit skip them). They need the DevTools protocol: `Input.dispatchTouchEvent` for holds, swipes and drags, `Input.imeSetComposition` and `Input.insertText` for composition, and a raw `Process` key (code 229) for the key that starts one. `touchscreen.tap` and `locator.tap()` cover plain taps. Touch points are viewport coordinates: scroll the target into view before measuring it, and measure source and target together.
- **What the touch and IME automation proves, and what it does not.** It proves the grid's own logic against the events a browser produces: tap, double tap, long press, swipe versus selection (and that scrolling is cancelled only while selecting), fill and resize by touch, hit-area sizes under `pointer: coarse`, and that composition events, the confirming Enter, and the first key of a composition behave as documented. It does not involve a physical touchscreen, iOS or Android, a real soft keyboard, an operating-system input method, candidate windows, or WebKit's and Firefox's composition ordering (Safari's late `compositionend` is covered by a unit test with synthetic events). Passing these tests is not evidence that a device works.
- Not covered by automation: IME on real input methods, pasting from a real spreadsheet application, touch on real devices, copy and cut through the system clipboard in Firefox and WebKit, and real Safari (macOS, iOS) and Firefox on other platforms. Run the manual checklist below before a release.

### Manual browser checklist

Run on the built playground (`pnpm build`, then `pnpm --filter playground exec next start`, open `/playground` and `/docs/bulk-edit`) in Firefox and in Safari on macOS. Note browser and version with the result.

- Copy a range in the grid (Ctrl/Cmd+C) and paste it into a spreadsheet application: rows and columns line up.
- Copy a block from real Microsoft Excel and from Google Sheets, select a cell in the grid, paste (Ctrl/Cmd+V): values land in the right cells, in one undo step; a block with bad values keeps them and lists the errors.
- Cut (Ctrl/Cmd+X) clears the cell and the text pastes elsewhere.
- Paste of a single cell into a multi-cell selection and of a block larger than the grid's remaining rows behaves as in Chromium.
- IME: with a Japanese or Chinese IME, open an editor (F2), compose text, and confirm Enter during composition does not commit or move the active cell; Enter after composition commits. Repeat with Vietnamese Telex (type `Vieejt`, check the editor shows `Việt` and nothing is committed until Enter), with Escape during a composition (it cancels the composition only), and in Safari, where `compositionend` comes before the confirming Enter.
- IME on a cell: with the grid cell focused (not an editor) and an IME active, type a composition (Telex, Japanese, Chinese). The editor opens, the composed text stays and the cell is not changed until Enter. A plain letter does the same, and Escape afterwards keeps the old value.
- Keyboard: arrows, Tab, Shift+arrows, F2, Escape, undo and redo (Cmd+Z, Cmd+Shift+Z on macOS).
- Fill handle drag, column resize and column pinning with the mouse.
- Touch, on a real phone or tablet (Safari on iOS, Chrome on Android) and a touch laptop: tap selects a cell, tap again on the active cell and double-tap open the editor and the soft keyboard; a swipe scrolls the grid without selecting; a long press (about half a second) starts a range and dragging extends it without scrolling, also to the edge, with no text-selection callout or context menu; the fill handle and a column's resize edge can be grabbed by finger and dragged, and the page does not scroll while they are; cells and handles are comfortable to hit. Note device, OS and browser version.
- Soft keyboard on a touch device: the editor stays visible above the keyboard and Enter commits (a keyboard's Go/Done key sends Enter).
- Smooth scrolling through 10,000 rows has no visible blank flashes.
- A drag (fill, selection) needs its target inside the viewport, so those specs set a taller viewport.

### Bulk-edit journeys and paste timing (GRID-038)

- `e2e/bulk-edit.spec.ts` runs the Phase 2 exit criteria on `/docs/bulk-edit`: paste a block with errors, reach each error with Tab and Enter, fix it with F2 and Enter, save with Enter. Only the first click (to put focus in the grid) and the filter setup use the mouse. It also covers an error in a row a filter hides, one undo after a paste, and a server error.
- `e2e/paste-performance.spec.ts` pastes 5,000 cells (1,000 rows by 5 text columns) into the playground's 10,000 rows and fails above 5 s. Measured on 2026-12-21, Chromium 1228 through Playwright 1.61.0, `next start` production build, Intel Core i5-10210U (8 threads, 16 GB), Windows 11, three runs: the pasted values showed after 127 to 149 ms, the change summary updated after 172 to 198 ms, and the longest main-thread task was 54 to 62 ms (one task over 50 ms). With the whole suite running in parallel the same paste took 477 ms and the longest task was 168 ms. That is not a noticeable freeze, so no follow-up issue. Asynchronous email checks start afterwards and are not part of the number. The full 10,000-row report stays with GRID-027.

### Performance benchmark (GRID-027)

- `pnpm perf` (after `pnpm build`) runs the 10,000-row benchmark in `e2e/perf/` and writes `test-results/performance.json`. It also runs the wide-grid benchmark (`e2e/perf/wide-columns.spec.ts`, column virtualization on and off) and writes `test-results/performance-wide.json`. It is not part of `pnpm e2e` or CI. The method, conditions and results are in `docs/performance.md`; do not quote frame rates from it.
