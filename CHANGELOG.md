# Changelog

All notable changes to Gridly are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/). Until 1.0, a minor version (0.1 → 0.2) can change the API.

## [Unreleased]

## [0.2.0] - 2026-12-25

### Upgrading from 0.1.0

- **Install Zod yourself if you use it.** Zod no longer comes with `@niano/gridly`. If a column passes a Zod `schema`, run `npm install zod` (3.25 or 4). Apps that only use `validate` functions or the built-in checks need nothing.
- **Check code that reads `importCsv` results.** Columns with `editor: "number"` now give numbers instead of text, and `rows` is typed `Record<string, unknown>[]` instead of `Record<string, string>[]`. `ok` can be `true` while `errors` lists cells that could not be converted, so check `errors.length` when you need a clean import.
- **Check CSS that styles the column menu.** Its markup and class names changed. The table in `docs/API.md` lists the current ones.
- **Check code that reads dates from `exportCsv`.** `Date` values are written as ISO 8601 text, such as `2026-12-21T00:00:00.000Z`.

### Added

- **`select` and `checkbox` editors.** `editor: "select"` edits a value from the column's `options` in a drop-down, and `editor: "checkbox"` edits a boolean. The list starts with "No selection" when the column accepts an empty value; an option with the value `""` replaces it with your own label. Paste, cut, fill and CSV import follow the same rules.
- **Type to edit.** Typing on an editable cell opens its editor and replaces the value, as in a spreadsheet. Escape keeps the old value.
- **Hide and show columns** from the column menu, or with the controllable `columnVisibility` state. `hideable: false` keeps a column in place. Pass `columnVisibility` to `exportCsv` to leave hidden columns out of the file.
- **Column virtualization.** Grids with 30 or more visible columns mount only the columns in view. `columnVirtualization` forces it on or off, and `columnOverscan` sets how many extra columns are mounted.
- **`height` prop on `Grid`.** A number is pixels, a string any CSS length such as `"60vh"` or `"100%"`. The default stays 400.
- **Undo and redo from your own buttons.** `useGridForm` returns `undo`, `redo`, `canUndo` and `canRedo`.
- **Typed CSV import.** `importCsv` takes a parser per column in `parsers`. `csvParsers` has ready-made ones for numbers, booleans and ISO dates.
- **Touch.** Tap to select, tap again to edit, long press and drag to select a range, and larger touch targets for fill and resize. Verified with Chromium's touch emulation, not on real devices.
- **Accessible name.** `aria-label` and `aria-labelledby` on `Grid`.
- **Pin icon in the header.** A pinned column shows a pin before its header text; clicking it unpins the column. With `pinnable: false` the icon is only a mark.
- **shadcn/ui theme.** The optional `@niano/gridly-themes/shadcn.css` gives the grid the colors and radius of a shadcn/ui app, in light and dark mode. It adds no dependency.
- **Cell types page in the docs**, showing how each of the four built-in editors looks at rest, while editing and after a paste. A GitHub form lets you request a type Gridly does not have.
- **Performance page in the docs**, with a few times measured on 10,000 rows and a link to the full report.

### Changed

- **A redesigned column menu.** It names its column, and every action has an icon and its own row, about 375 pixels tall instead of 700. "Sort A to Z" reads "Sort low to high" in a number column, pressing the pressed pin side unpins, and two buttons change the width in steps. The list of columns moved to a second view, "All columns", with an eye per column, a search and "Show all"; Escape goes back to the first view, then closes the menu.
- **Wide grids are a setting in the playground.** Columns can be 12, 30, 120 or 300, always with 10,000 rows. The old `/playground/wide` address redirects there. The settings are in four tabs, with every value in view. "Show code" puts the code of the setup in place of the table: files you can copy into an app, the same ones StackBlitz opens.
- **Clearer docs and playground.** An illustrated "How to play" replaces the list of things to try, the docs sidebar folds by group, the outline of a page marks the section in view, and every code block uses the Dracula theme. Shortcuts are drawn as keys, with ⌘ on a Mac and Ctrl elsewhere. The keyboard page is a list for a phone too, with a grid that names each key you press.
- **Zod is an optional peer dependency** (`^3.25.0 || ^4`) of `@niano/gridly`. A column `schema` can be any object with a compatible `safeParse`.
- **`importCsv` converts text** in `number`, `select` and `checkbox` columns, the same way paste does. Text it cannot convert stays in the row and is listed in `errors` with its `column`.
- **`exportCsv` writes `Date` values as ISO 8601 text.**
- **Paste uses the browser's `paste` event.** Ctrl/Cmd+V needs no clipboard permission and works on plain HTTP. Copy and cut still use the Clipboard API.
- **Taller cells on touch screens.** In the default theme, cells and headers are at least 44 pixels high when the main pointer is a finger.

### Fixed

- **Text sits in the middle of a row taller than it**, on touch screens or with a larger `rowHeight`, instead of at the top.
- **The playground fits a phone.** The settings start closed, so the table is on the first screen, and the buttons line up in rows.
- **The column menu opens by touch.** The touch area of the resize handle covered its button.
- **Safari on iPhone no longer zooms the page** when a cell editor or a filter opens. Their text is at least 16 pixels on touch screens. Not checked on a real iPhone.
- **Input methods (IME).** The Enter or Escape that ends a composition, for example in Vietnamese or Japanese, no longer commits or cancels the cell. Checked with simulated composition in Chromium, not with real input methods.
- **Space on a cell no longer scrolls the page**, for example on a select or read-only cell.
- **A cell with an error, scrolled sideways, no longer covers a pinned column**. Its error message goes under the pinned column too, and moves along the cell to stay readable while there is room.

## [0.1.0] - 2026-12-21

The first release.

### Added

- **Packages.** `@niano/gridly-core` (framework-independent data, selection, clipboard and history logic), `@niano/gridly` (the `Grid` component and form API) and `@niano/gridly-themes` (an optional stylesheet). ESM only, with TypeScript declarations; `react` and `react-dom` 19 are peers.
- **Core engine.** Stable row and column identities, immutable cell and row updates, all-or-nothing batches, transactions, and undo and redo history.
- **Grid.** Built on TanStack Table V9, with row virtualization through TanStack Virtual.
- **Focus, selection and keyboard.** An active cell, cell and range selection, and spreadsheet keyboard navigation.
- **Editing and validation.** Editing in the active cell with text and number editors; per-column `validate` functions and Zod `schema`s; async validation per column.
- **Clipboard.** Copy, cut and multi-cell paste as TSV, compatible with Excel and Google Sheets. Pasted text is converted for each column, and values that fail validation are kept and shown as cell errors.
- **Drag to fill**, and one undo step for each edit, paste or fill.
- **Sorting, filtering and columns.** Sorting, column filters and column menus; resizing, pinning and reordering columns.
- **CSV.** `importCsv` and `exportCsv`.
- **Theming.** `--gridly-*` CSS variables, semantic class names, and a light and a dark theme with their own palette.
- **Custom cells.** Custom cell renderers and editors.
- **Controlled state.** Controlled and uncontrolled modes for sorting, filters, column widths, pinning, order, selection and active cell.
- **Accessibility.** Grid semantics for screen readers.
- **Bulk-edit forms.** `useGridForm` and `GridErrorList`. A grid with an editable column is a form: changes stay a draft, invalid values are kept and listed as cell errors, changed and invalid cells are marked, and `onSubmit` receives every change at once.
- **Documentation site and playground** with guides, an API reference, live validation examples, and a link to the GitHub repository with its star count.
- **Quality.** Unit and integration tests, Playwright journeys, a 10,000-row performance report, and a check that installs the packed packages into a clean project.

[Unreleased]: https://github.com/nghia2742/gridly/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/nghia2742/gridly/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/nghia2742/gridly/releases/tag/v0.1.0
