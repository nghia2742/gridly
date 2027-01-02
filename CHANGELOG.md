# Changelog

All notable changes to Gridly are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/). Until 1.0, a minor version (0.1 → 0.2) can change the API.

## [Unreleased]

### Upgrading from 0.4.0

- **Sorting text with accents** now puts accented letters beside the plain ones, and select columns order their labels without regard to case.
- **Pasting and CSV import refuse more numbers** instead of guessing: more digits than a number holds, and `1.234` in a column that also has values in the other notation.
- **Pasted text is trimmed.** Set `trim: false` on a column to keep the spaces.
- **A pasted header row is left out,** when every cell of it names its column.
- **Merged cells from a spreadsheet fill every place they cover.** Set `pasteMerged="first"` for the old result.
- **Headers of editable columns that refuse an empty cell now end with `*`,** number columns included. Remove your own `*` from the header text, or hide ours with `.gridly-header-required { display: none }`.
- **From 20,000 cells, a paste runs in slices:** `onDataChange` is called after the paste event, not during it.
- **From 50,000 rows, a sort runs in slices:** the old order stays until the new one is ready, and the grid has `aria-busy`.

### Added

- **`time` and `phone` cell types,** and settings for a type as an object: `editor: { type: "phone", country: "VN" }`.
- **`duration`, `rating`, `person` and `file` cell types.**
- **File preview.** A click on a file in a `file` cell shows images, video, audio, PDF and text in a dialog over the page; other files offer a new tab and a download.
- **Settings for the older types:** `maxLength`, `case`, `min`, `max`, `unit`, `display`, `dateStyle`, `hour12`, `allowNew`, `text` and `domains`.
- **`color` on an option** shows it as a tag.
- **Required columns show a red `*`.** Gridly finds them from your rules. `required: true` replaces a rule for empty cells, and `required: false` lets a number be empty.
- **`locale`** on `Grid`, `useGridForm`, `importCsv` and `exportCsv`.
- **`format: { style: "decimal" }`,** and `đ` or `vnđ` in VND columns.
- **Vietnamese dates** such as `1 thg 2, 2026`.
- **A busy state** for a long sort or paste: what is going on, how far the paste is, and Cancel. Labels `view.sortingRows`, `view.pastingCells` and `view.cancel`.
- **A result bar** after a paste that left errors or lost a part, with "Next error" and "Undo paste".
- **`pasteMerged`** on `Grid`, and the labels `view.sorting`, `grid.pastedHeader`, `grid.pastedMerged`, `cells.tooManyDigits` and `cells.ambiguousNumber`.

### Fixed

- Sorting a million emails or names is faster and no longer freezes the page.
- "Saved" is no longer cut off in the toolbar.
- Text typed with separate accent marks (NFD) matches its select option.
- The line around the selected cell is thinner and softer.
- Messages under the rows, such as a blocked paste, stay in view in a scrolled table. The blocked-paste message stays until the next key or press.
- A paste of about 130,000 rows or more no longer fails with nothing pasted.
- After a large paste into a column with `validateAsync`, each later edit no longer pauses for seconds.
- Large pastes are faster.

## [0.4.0] - 2026-12-27

### Upgrading from 0.3.0

- **`importCsv` with `hasHeaderRow` matches columns by name,** not by place. A file with other header texts than your columns' `header` or `id` is no longer loaded by place: pass `matchBy: "position"` to keep that. A file with more or fewer columns is no longer rejected; check `unmatched` and `missing`.

### Added

- **`unique` columns,** alone or within other columns: `unique: { within: ["order", "sku"] }`. Every cell of a duplicate is marked and blocks Save.
- **`validateRows`** for rules over all rows, on `useGridForm` and `Grid`.
- **`labels.cells.duplicate`,** the text for a `unique` error.
- **`importCsv` options and results:** `matchBy`, `unmatched` and `missing`.

### Fixed

- **A CSV file with reordered columns no longer imports values into the wrong fields.**
- **`exportCsv` writes no header that `importCsv` refuses,** also when headers and column IDs repeat each other.
- **A cleared number says "Invalid number"** (`labels.cells.invalidNumber`), as after Delete and paste.
- **Tables taller than the browser allows,** about 500,000 rows of 35px in Firefox and 950,000 in Chrome, can be scrolled to the last row. In Firefox the header also stays in place there; it used to scroll away from about 256,000 rows.

### Changed

- **Only rows and cells that change render again.**
- **Large tables sort, filter and edit much faster.** Gridly has its own row model and its own virtualization, and no longer depends on `@tanstack/react-table` or `@tanstack/react-virtual`. The public API is the same. With 1,000,000 rows in [our benchmark](docs/performance.md), sorting text went from 8.3 s to 1.3 s, one edit from 4.4 s to 23 ms and opening the table from 3.7 s to 77 ms.
- **About 31 kB (gzip) smaller,** 109.6 kB down to 78.3 kB of JavaScript. `@niano/gridly` no longer depends on `react-hook-form` and TanStack; the cell editor behaves as before.
- **The npm packages are about half the size.** No source maps (they pointed at files that were never published), no comments in the JavaScript, and declarations only for what you can import. Doc comments on the public types stay.

## [0.3.0] - 2026-12-27

### Upgrading from 0.2.0

- **Tab moves from cell to cell,** and on to the next row at the end of one, both on a selected cell and in an open editor. Before, it left the grid. Press Escape, then Tab, to leave from the middle of the table.
- **A new toolbar replaces the bar above an editable grid.** It has undo, redo, add row, find, columns, discard and save in one frame with the grid and the pager. `toolbar={false}` leaves it out, `toolbar={[...]}` picks the buttons, and `renderActions` still replaces it. The classes `gridly-form-actions` and `gridly-form-summary` are gone.
- **The default texts are "Save" and "Discard"**, not "Save changes" and "Discard changes". Discard only shows while there is something to discard, and Save is disabled without changes. Tests that look for the old texts need the new ones; `labels` can bring the old ones back.
- **With a toolbar, `className` is on the frame** around toolbar, grid and pager, no longer on the scrolling element, which keeps `gridly-grid`. A string `height` sizes the whole frame.
- **A right-click on a cell opens the grid's menu in every editable grid,** also without `createRow`, in place of the browser's. `rowMenu={false}` gives the browser's back. The menu uses `gridly-menu` classes now. It also opens on the address of a `link` or `email` cell, with "Open link".
- **Ctrl/Cmd+C, Ctrl/Cmd+X, Delete and Backspace act on the active cell while nothing is selected,** and the fill handle is on it. Before, they did nothing after an edit, a paste or an undo, and a copy left the old text in the clipboard.
- **With pages, the bar under the grid counts the ticked rows** and can clear them, when no bar above the grid does.
- **A number column filters by "Equals" first.** Its filter used to look for the typed digits anywhere, so `5` also found `15`. It now starts at "Equals", with greater, less and between beside it. Date and choice columns have their own conditions too. A filter you pass as a plain string still means "contains" everywhere.
- **Filling two or more numbers counts on.** Select `1` and `2` and drag: the next cells are `3` and `4`, not `1` and `2` again. Dates count on as well. Hold Ctrl/Cmd when you let go to repeat the values instead. One number is still copied; with Ctrl/Cmd it counts up.
- **Paste repeats over a larger selection.** Pasting one value into a selection fills all of it, and a block repeats when it fits the selection a whole number of times. Before, a paste wrote the copied cells once.
- **Changing the ID field of a row** now reports a deleted row and an added row in the form. It used to report one changed row. Handle `deletedRows` and `addedRows` in `onSubmit` if users can edit the field `getRowId` reads.
- **The type of `column.validate` takes the row** as a second argument, `(value, row)`. Functions that take only the value keep working. If your function has a second parameter of its own with a default value, that default no longer applies: write `validate: (value) => check(value)`. Code that calls `column.validate` itself has to pass a row.
- **Check code that reads `column.editable`.** It can be a function of the row now, not only `true` or `false`.
- **Ctrl/Cmd+F opens the grid's find bar** while the focus is in the grid, not the browser's search. `find={false}` gives the key back to the browser.
- **The filter menus store other values.** Filters set in the menu of a select or checkbox column are now `{ operator: "anyOf", values: [...] }`. Number and date columns store a condition too. Check code that reads or stores `columnFilters`.
- **Shift+click on a header adds a column to the sort,** so `sorting` can hold more than one entry. Check code that reads only `sorting[0]`.
- **`GridSubmitOutcome` has a new status, `"partial"`,** and `GridEditorKind` has more members. A `switch` or `Record` that lists every one of them needs the new ones to compile. You only get `"partial"` when your `onSubmit` returns `saved`.
- **`columnId` of a `GridServerError` is optional now.** Code that reads it from that type has to allow `undefined`.
- **`reset(nextData)` while a submit runs** keeps `nextData` as the original rows. Before, the submitted rows replaced them when the submit ended.
- **Enter and Tab in an editor move on, as in a spreadsheet.** Enter saves and goes down, Tab saves and goes right, and Shift goes the other way. Before, the focus stayed on the edited cell and Tab left the table. On a cell, Shift+Enter now goes up. Custom editors are not changed.
- **Discard can be undone.** `reset()` without rows is now one undo step, so `canUndo` is true after it and Ctrl/Cmd+Z brings the changes back. Call `reset(nextData)` when they must not come back.
- **`reset()` while a submit runs** no longer leaves the saved edits behind as reversed changes. The rows your server saved become the original rows. The Discard button is disabled while the form saves.
- **New `data` on `Grid` during or after a save** no longer drops what is still unsaved. The new rows appear when the save ends, and refused edits stay with their errors. Without a save, new `data` still starts the form again.

### Added

- **A toolbar** that fits itself to the width of the grid, with your own buttons and controls, a CSV export button, and Duplicate, Copy and Delete for ticked rows (`toolbar`, `GridToolbarItem`).
- **A fuller right-click menu:** cut, copy, paste, copy with headers, clear, filter by the clicked value, the row actions, and your own items (`rowMenu`).
- **React 18.** Gridly works with React 18 and 19, and is tested with both.
- **Add and delete rows.** Give the grid a `createRow` and call `addRows`, `insertRow`, `duplicateRow` or `deleteRows` on the form, or use the toolbar and the right-click menu. With `pasteOverflow: "addRows"`, a paste past the last row adds the missing rows. Each is one undo step. A new row starts without errors: required cells nobody filled in are marked when the user saves. `onSubmit` also gets `addedRows` and `deletedRows`, and can return the real `ids` from your server.
- **Save some rows and refuse others.** `onSubmit` can return `saved: "others"` or a list of row IDs next to `errors`. The saved rows are done, the others stay changes. An error without a `columnId` refuses the whole row and is in `form.rowErrors`.
- **A draft that survives a reload.** `persistDraft` keeps unsaved changes in the browser and brings them back, without writing over data that changed since. It also stays when the rows are fetched again. `form.restoredDraft` says what came back. It is stored as plain text, so do not use it for secret data. `warnOnLeave` makes the browser ask before the page is left.
- **Rows from a server.** `useGridServerData` loads blocks of rows as the user scrolls, and your server sorts and filters. Rows far from the view are dropped after some thousands and load again when needed, so a long scroll stays fast. Edits stay in the draft meanwhile, and `form.conflicts` lists cells that also changed on the server, and `form.rowConflicts` rows that were deleted on one side and changed on the other. For pages you load yourself there are `manualSorting`, `manualFiltering` and `filterChoices`.
- **Six more cell types.** `date`, `datetime`, `longtext`, `link`, `email` and `multiselect`. A `select` can have a search field with `searchable`, and `format` shows a number as currency or percent. Pasted dates and amounts such as `1 Feb 2026` and `$1,200.50` are read. An unclear date such as `01/02/2026` is an error until the column says `dateOrder`.
- **Filters by type.** Conditions for text, numbers and dates, and a checklist for choices. `GridFilterCondition` is plain JSON, so you can store it.
- **Sort by several columns.** Shift+click a header, or Shift+Enter on it, adds the column to the sort.
- **Find and replace.** Ctrl/Cmd+F opens a bar in the grid. "Replace all" is one undo step. `find={false}` turns it off.
- **Select rows.** A checkbox per row, `rowSelection` state, and `renderSelectionActions` for your own bulk actions.
- **Totals.** `summary` on a column shows a sum, average, minimum, maximum or count at the bottom.
- **Pages.** `defaultPagination` or `pagination` splits the rows into pages, with a bar to change them. The draft, undo, find and totals cover all pages, and a paste longer than the page continues on the next ones. Not for rows from `useGridServerData`.
- **Header groups.** Columns next to each other with the same `group` share a header above them.
- **Fit to content.** Double-click the edge of a header, or use the column menu, to make a column as wide as its content.
- **Loading and empty states.** `loading` shows placeholder rows, and `emptyState` is what an empty grid shows.
- **Locks per row.** `editable` can be a function of the row. Locked cells are skipped by paste, cut, Delete, fill and replace.
- **Your language.** `labels` replaces any text the grid shows or reads out. `defaultLabels` lists them.
- **More keys.** Delete and Backspace clear the selected cells. Ctrl/Cmd+A selects all. Home, End, Page Up, Page Down and Ctrl/Cmd+arrow keys jump, and extend the selection with Shift. Shift+Space selects a row when rows can be selected.
- **New docs pages** for rows, find, row selection and totals, saving, server data, and translation. The playground has the new features too.
- **The Keyboard shortcuts page has a table for every group of keys,** and ticks off the keys you press.
- **A new Compare page in the docs.** Pick one of five grids and see it next to Gridly, feature by feature.
- **A Vite setup guide** on the Getting started page, and a **High contrast** theme in the Theme builder and the Theming page.

### Fixed

- **Copy, cut, Delete and Backspace after an edit, a paste or an undo** no longer do nothing on the cell that has the frame.
- **Enter in a filter field** closes the column menu. The same key press used to open it again.
- **Shift+Enter on a header in Firefox** adds the column to the sort. It used to sort by that column alone.
- **The right-click menu in large tables** opened slowly, the more rows the longer. It no longer asks every cell whether it is selected.

### Changed

- **Double-clicking the edge of a header** fits the column to its content when it still has its first width. After a resize it goes back to that width, as before.
- **The playground's settings are beside the table** from 1024 px wide, in three tabs: Table, Features and Server. On a narrower screen they start closed, above it.
- **The playground starts with Select rows on,** and a line under the table says what a right-click on a cell does, or on a touch screen what a ticked row does.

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

[Unreleased]: https://github.com/nghia2742/gridly/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/nghia2742/gridly/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/nghia2742/gridly/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/nghia2742/gridly/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/nghia2742/gridly/releases/tag/v0.1.0
