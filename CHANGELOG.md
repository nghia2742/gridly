# Changelog

All notable changes to Gridly are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions will follow [Semantic Versioning](https://semver.org/) once the packages are published. IDs such as GRID-018 refer to the backlog in [`backlogs/issues/`](backlogs/issues/).

## [Unreleased]

### Added

- **`height` prop on `Grid`.** `height?: number | string` sets the height of the scroll container: a number is pixels, a string any CSS length such as `"60vh"` or `"100%"`. The default stays 400.
- **Paste through the browser `paste` event.** Ctrl+V no longer uses `navigator.clipboard.readText`: no clipboard permission and it works on plain HTTP.
- **Accessible name and form undo.** `aria-label` and `aria-labelledby` on `Grid`; `useGridForm` returns `undo`, `redo`, `canUndo` and `canRedo`.
- **Typed CSV import.** `importCsv` takes per-column `parsers` and ships `csvParsers`; `exportCsv` writes dates as ISO text.
- **Hide and show columns.** Controllable `columnVisibility`, a column menu entry and a Columns checklist; `exportCsv` skips hidden columns by default.
- **`select` and `checkbox` editors.**
- **Column virtualization**, automatic for wide grids (`columnVirtualization`, `columnOverscan`).
- **Touch and IME.** Tap, double tap, long-press range selection, touch fill and resize; composition no longer fires shortcuts or commits early. Verified with Chromium emulation, not real devices.
- **shadcn/ui theme.** The optional `@niano/gridly-themes/shadcn.css` gives the grid the colors and radius of a shadcn/ui app, in light and dark mode. It needs neither shadcn/ui nor Tailwind as a dependency.

### Changed

- **No blank line in the `select` editor.** The empty choice now reads "No selection", and is left out when the column's `validate` or `schema` rejects `""`. An option with the value `""` replaces it with your own label.
- **Zod is now an optional peer dependency** (`^3.25.0 || ^4`) of `@niano/gridly`. Apps that use `schema` must install `zod` themselves.

### Fixed

- **Space on a cell no longer scrolls the page**, for example on a select or read-only cell.

## [0.1.0] - 2026-12-21

The first release.

### Added

- **Packages.** `@niano/gridly-core` (framework-independent data, selection, clipboard and history logic), `@niano/gridly` (the `Grid` component and form API) and `@niano/gridly-themes` (an optional stylesheet). ESM only, with TypeScript declarations; `react` and `react-dom` 19 are peers (GRID-001, GRID-028).
- **Core engine.** Stable row and column identities, immutable cell and row updates, all-or-nothing batches, transactions, and undo and redo history (GRID-004 to GRID-007).
- **Grid.** Built on TanStack Table V9, with row virtualization through TanStack Virtual (GRID-003, GRID-010, GRID-011).
- **Focus, selection and keyboard.** An active cell, cell and range selection, and spreadsheet keyboard navigation (GRID-009, GRID-012 to GRID-014).
- **Editing and validation.** Editing in the active cell with text and number editors; per-column `validate` functions and Zod `schema`s; async validation per column (GRID-015, GRID-016, GRID-031, GRID-037).
- **Clipboard.** Copy, cut and multi-cell paste as TSV, compatible with Excel and Google Sheets. Pasted text is converted for each column, and values that fail validation are kept and shown as cell errors (GRID-008, GRID-017, GRID-018).
- **Drag to fill**, and one undo step for each edit, paste or fill.
- **Sorting, filtering and columns.** Sorting, column filters and column menus; resizing, pinning and reordering columns (GRID-019).
- **CSV.** `importCsv` and `exportCsv` (GRID-020).
- **Theming.** `--gridly-*` CSS variables, semantic class names, and a light and a dark theme with their own palette (GRID-021, GRID-039).
- **Custom cells.** Custom cell renderers and editors (GRID-022).
- **Controlled state.** Controlled and uncontrolled modes for sorting, filters, column widths, pinning, order, selection and active cell (GRID-023).
- **Accessibility.** Grid semantics for screen readers (GRID-024).
- **Bulk-edit forms.** `useGridForm` and `GridErrorList`. A grid with an editable column is a form: changes stay a draft, invalid values are kept and listed as cell errors, changed and invalid cells are marked, and `onSubmit` receives every change at once (GRID-032 to GRID-036, GRID-040).
- **Documentation site and playground** with guides, an API reference, live validation examples, and a link to the GitHub repository with its star count (GRID-030, GRID-042, GRID-043).
- **Quality.** Unit and integration tests, Playwright journeys, a 10,000-row performance report, and a check that installs the packed packages into a clean project (GRID-025 to GRID-027, GRID-029, GRID-038).

### Removed

- The strict edit policy. Paste, fill and cut keep invalid values and report them as cell errors (GRID-041).

[Unreleased]: https://github.com/nghia2742/gridly/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/nghia2742/gridly/releases/tag/v0.1.0
