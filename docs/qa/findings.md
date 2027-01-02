# Findings

Bugs and UX problems found while testing, newest number last. How to record one: `docs/agents/qa.md`. Screenshots are in the project folder `qa/`.

| ID | Kind | Status | In short |
|---|---|---|---|
| BUG-001 | bug | fixed | After an edit, a paste or an undo, copy, cut and Delete do nothing |
| BUG-002 | bug | fixed | Dead link from the rows page to the API reference |
| BUG-003 | ux | fixed | Selecting the rows of all pages shows no count |
| BUG-004 | ux | fixed | On a small laptop the playground shows one row of the table |
| BUG-005 | ux | fixed | Discard and Reset table drop every edit in one click, and Undo cannot bring them back |
| BUG-006 | ux | fixed | The Controlled state page does not have the shared page structure |
| BUG-007 | ux | fixed | "Row selection need Gridly 0.3.0" beside the StackBlitz button |
| BUG-008 | bug | fixed | In a table that starts empty, discarding a restored draft cannot be undone |
| BUG-009 | bug | fixed | Enter in a filter field applies the filter, but the column menu stays open |
| BUG-010 | ux | fixed | While typing, Enter and Tab do not move on to the next cell as in a spreadsheet |
| BUG-011 | bug | fixed | In Firefox, Shift+Enter on a header replaces the sort instead of adding to it |
| BUG-012 | bug | fixed | Tab inside a date saves half a date and types the rest into other cells |
| BUG-013 | ux | fixed | On a phone, the Keyboard page speaks of tables that are not shown |
| BUG-014 | ux | fixed | Two headers of the Edit table on the Keyboard page are cut off |
| BUG-015 | ux | fixed | High contrast theme: Find, Replace and filter fields have no visible edge in dark mode |
| BUG-016 | ux | fixed | A second Tab leaves the table: Tab on a selected cell does not move to the next one |
| BUG-017 | bug | fixed | A second error in a row is not marked in its cell |
| BUG-018 | bug | fixed | Above about 428,000 rows the scrollbar falls behind the pointer |
| BUG-019 | bug | fixed | Showing or hiding the toolbar at runtime leaves the grid without rows |
| BUG-020 | bug | fixed | In 1,000,000 rows, typing in an editor that was scrolled away shows other rows |
| BUG-021 | bug | fixed | In 1,000,000 rows, a table hidden by React `Activity` jumps on the first scroll |
| BUG-022 | ux | fixed | Typing in an editor that was scrolled away leaves it under the header |
| BUG-023 | ux | fixed | With rows of uneven height, Ctrl+End, Find and `goToCell` stop before the cell is in view |
| BUG-024 | ux | fixed | Undo and redo in a sorted table scroll to where the row was |
| BUG-025 | ux | fixed | The 1M button sticks out of the playground settings |
| BUG-026 | ux | fixed | The doc comment of `GridColumnMeta` is gone from the types |
| BUG-027 | ux | fixed | Performance page: the download bars do not stand on one line in a narrow window |
| BUG-028 | bug | fixed | The "All rows" example says "more than 100%" when a share is cleared |
| BUG-029 | ux | fixed | Sorting server rows from the app's own state loads a page nobody sees |
| BUG-030 | ux | fixed | A cleared number is refused with "expected number, received undefined" |
| BUG-031 | bug | fixed | `exportCsv` can write the same header twice, which `importCsv` then refuses |
| BUG-032 | ux | fixed | The first edit with `unique: { within }` in 1,000,000 rows takes over a second |
| BUG-033 | bug | fixed | Firefox: past 8.9 million pixels of rows the header scrolls away |
| BUG-034 | bug | fixed | A far scroll right after the wheel lands away from the scrollbar |
| BUG-036 | bug | fixed | A large sorted table shows the wrong order for a moment after an add, delete or filter |
| BUG-037 | bug | fixed | A row added to a large sorted table is not brought into view |
| BUG-038 | bug | fixed | A number with an exponent does not come back from a CSV file or a copy |
| BUG-039 | bug | fixed | Long text from Excel may fill the empty cells beside it |
| BUG-040 | ux | fixed | A number in doubt is refused in the words of a developer |
| BUG-041 | bug | open | "Undo paste" can undo an earlier edit instead of the paste |
| BUG-042 | bug | open | With `pasteOverflow="addRows"` the paste bar misses errors in added rows, or does not show |
| BUG-043 | bug | open | A number in doubt becomes 250 đồng with F2 and Enter |
| BUG-044 | bug | open | Undoing the delete of a row in a large sorted table jumps to the end |
| BUG-045 | bug | open | "Next error" skips errors once one is fixed, and does not start at the first after a second paste |
| BUG-046 | bug | open | A whole currency with three decimals does not come back from a CSV file |
| BUG-047 | bug | open | After "Undo paste" or Close in the paste bar, the keyboard no longer works in the grid |
| BUG-048 | ux | open | In a sorted table "Next error" goes in the order of the data |
| BUG-049 | ux | open | Small things in the paste bar |
| BUG-041 | bug | fixed | "Undo paste" can undo an earlier edit |
| BUG-042 | bug | fixed | The paste bar miscounts added rows |
| BUG-043 | bug | fixed | A number in doubt becomes 250 đồng with F2 and Enter |
| BUG-044 | bug | fixed | Undoing a delete in a large sorted table jumps to the end |
| BUG-045 | bug | fixed | "Next error" skips errors |
| BUG-046 | bug | fixed | A whole currency with three decimals does not come back from CSV |
| BUG-047 | bug | fixed | The keyboard stops after Undo paste or Close |
| BUG-048 | ux | fixed | "Next error" goes in the order of the data |
| BUG-049 | ux | fixed | Small things in the paste bar |
| BUG-052 | bug | fixed | `pnpm test` is red: the two new theme tokens break two tests |
| BUG-053 | bug | fixed | A file address like `/\host` links to another site |
| BUG-054 | bug | fixed | The "Contains" filter of a file column finds nothing |
| BUG-055 | bug | fixed | An address typed in the file editor is thrown away by Done or a click elsewhere |
| BUG-056 | bug | fixed | The file editor cannot be used fully by keyboard |
| BUG-057 | bug | fixed | A pasted name with a comma splits in a person column with `multiple` |
| BUG-058 | bug | fixed | A person column sorts by ID, not by name |
| BUG-059 | bug | fixed | With `allowNew`, Tab or a click elsewhere drops the typed value |
| BUG-060 | bug | fixed | Find misses checkbox words and the unit of a number |
| BUG-061 | ux | fixed | Filters of phone, time and checkbox words do not speak the words of the cell |
| BUG-062 | ux | fixed | Typing a digit on a rating cell does nothing |
| BUG-063 | ux | fixed | Two people with the same name cannot be told apart in the list |
| BUG-064 | ux | fixed | The file editor looks unstyled, and its buttons are tiny on a phone |
| BUG-065 | ux | open | Small things in the new cell types (left: filling two times does not count on) |
| BUG-066 | bug | fixed | An invalid typed file address is saved unseen |
| BUG-067 | bug | fixed | Tab out of the file editor loses the keyboard |
| BUG-068 | bug | fixed | Removing a file by key leaves the editor stuck open |
| BUG-069 | bug | fixed | A rating above 9 cannot be typed |
| BUG-070 | bug | fixed | With `allowNew`, search text is saved as a new value |
| BUG-071 | ux | fixed | Replace does nothing to checkbox words |

## BUG-001 Copy, cut and Delete do nothing after an edit

- **Found:** 2026-12-26 on `d1c0d87`. Copy also fails on the live 0.2.0 site. **Fixed** in `189c7cf`: these keys act on the active cell when nothing is selected. Checked for all three keys after an edit, a paste and an undo.
- **Steps:** on `/playground`, copy "Priya Shah". Click the first name, type "New name", press Enter, then Ctrl+C. Click another name and press Ctrl+V.
- **Expected:** "New name" is pasted, as in Excel.
- **Actual:** "Priya Shah" is pasted. The edited cell still has its frame, but the selection was reset, so Ctrl+C did nothing and said nothing. The same happens after a paste and after an undo, and with Ctrl+X and Delete.
- **Why it matters:** the user pastes old data without noticing.
- **Cause:** the copy, cut and Delete branches of `GridCore.tsx` stop when no cell is selected. They could use the active cell. `docs/API.md` section 20 has to change with it.
- **Evidence:** `qa/0.3.0-d1c0d87/copy-after-edit.png`; three journeys in `e2e/core-features.spec.ts`.

## BUG-002 Dead link on the rows page

- **Found:** 2026-12-26 on `d1c0d87`. **Fixed** together with this file.
- **Steps:** on `/docs/rows`, click "API reference" near the end.
- **Actual:** it pointed to `#grid-props`, which does not exist; the section is `#props`.
- **Evidence:** `e2e/site-links.spec.ts`.

## BUG-003 No count after selecting the rows of all pages

- **Found:** 2026-12-26 on `d1c0d87`. **Fixed** in `189c7cf`: the bar says "48 rows selected" and has a button to clear.
- **Steps:** on `/docs/pagination`, tick the box in the header, then "Select all 48 rows".
- **Expected:** "48 rows selected", with a way to clear it.
- **Actual:** the button disappears and nothing else changes. It looks the same as 10 selected rows.
- **Evidence:** `qa/0.3.0-d1c0d87/select-all-pages-no-count.png`, and fixed `qa/0.3.0-189c7cf/select-all-pages-fixed.png`.

## BUG-004 Little of the table on a small laptop

- **Found:** 2026-12-26 on `d1c0d87`. **Fixed** in `4be5dd7`: the settings start closed in a window lower than 800 px. The first row is now at 362 px, with 10 rows in view at 1366 × 720.
- **Steps:** open `/playground` at 1366 × 720.
- **Actual:** the first row starts at 671 px, so one row is in view, and 6 at a height of 900. The settings are open and two rows of buttons follow.
- **Idea:** start the settings closed below a height of about 800 px, as on a phone. The new menu bar also saves a row. Checked again on `189c7cf`, with the menu bar: 668 px, still one row.
- **Evidence:** `e2e/playground-height.spec.ts`; `qa/0.3.0-d1c0d87/playground.png` (at 1440 × 1000), and fixed `qa/0.3.0-4be5dd7/playground-1366x720.png`.

## BUG-005 Discard and Reset table cannot be taken back

- **Found:** 2026-12-26 on `189c7cf`. **Fixed** in `4be5dd7`: both are one undo step. Checked with changed cells, an added and a deleted row, errors, a save before it, a restored draft, a sorted second page and server data. The case left then is BUG-008.
- **Steps:** on `/playground`, edit three cells and press Discard. Then press Undo. Do the same with Reset table.
- **Expected:** a click by mistake can be undone, as in a spreadsheet.
- **Actual:** all edits are gone at once. After Discard, Undo still looks ready, but a press changes nothing, says nothing and turns it grey. After Reset table it is grey right away. In a narrow bar both are only an icon: a cross next to Save, and a round arrow that looks like "reload".
- **Idea:** make Discard one undo step. That also gives the Undo button something to do.
- **Evidence:** `e2e/discard.spec.ts`; before the fix, `qa/0.3.0-189c7cf/reset-before.png` and `reset-after.png`.

## BUG-006 Controlled state has the old page structure

- **Found:** 2026-12-26 on `189c7cf`. **Fixed** in `4be5dd7`.
- **Steps:** compare `/docs/controlled-state` with `/docs/rows`.
- **Expected:** the shared structure: demo first, "How to use it", "Options", "Good to know".
- **Actual:** "Try it", "State domains and props", "Examples", "Edge cases".
- **Evidence:** `qa/0.3.0-189c7cf/controlled-state-old-frame.png`.

## BUG-007 Grammar beside the StackBlitz button

- **Found:** 2026-12-26 on `189c7cf`. **Fixed** in `4be5dd7`.
- **Steps:** open `/playground?selectRows=1&rows=100`.
- **Expected:** "Row selection needs Gridly 0.3.0."
- **Actual:** "Row selection need Gridly 0.3.0." `stackblitz-project.ts:33` always writes "need". It goes away once 0.3.0 is out, but comes back with the next version.

## BUG-008 A discarded draft is lost when the table starts empty

- **Found:** 2026-12-26 on `4be5dd7`, with a component test. **Fixed** in `dcea5b7`: the rows come back with what was typed in them, also after another reload. No page of the site starts empty with a draft, so it cannot be seen there.
- **Steps:** a form with `initialData: []`, `createRow` and `persistDraft`. Add two rows, reload so that the draft comes back, press Discard, then Undo.
- **Expected:** the two rows come back, as they do when the table starts with rows.
- **Actual:** Undo is grey (`canUndo` is false) and the rows are gone.
- **Why it matters:** only this case loses work, but an empty table is a common way to start entering data.
- **Evidence:** "can be taken back for rows that were restored into an empty table" in `packages/react/src/form/discard.test.tsx`.

## BUG-009 Enter in a filter field does not close the column menu

- **Found:** 2026-12-26 on `85eb347` by the work on the Keyboard shortcuts page, also in 0.2.0. **Fixed** in `3584b62`.
- **Steps:** on `/playground`, open the menu of Name, type "Maya" in the filter and press Enter.
- **Expected:** the filter applies and the menu closes, with the focus back on its button.
- **Actual:** the filter applies, but the same key press then works the button that gets the focus, which opens the menu again. Chromium and WebKit do this, Firefox does not.
- **Evidence:** "Enter in a filter field closes the menu" in `e2e/shortcuts.spec.ts`.

## BUG-010 Enter and Tab do not go on to the next cell while typing

- **Found:** 2026-12-26 on `85eb347`. **Fixed** in `e2ed06a`.
- **Steps:** on `/docs/editing`, press F2 on a name, type, and press Enter. Do it again and press Tab.
- **Expected:** as in Excel and Google Sheets, Enter saves and goes one row down, Tab saves and goes one column right.
- **Actual:** Enter saves and stays on the cell, so the next row needs a second Enter. Tab saves and leaves the whole table, so the next key does nothing in it. On a cell, Shift+Enter does nothing; a spreadsheet goes up.
- **Why it matters:** typing a list or a row by keyboard takes one more key for each cell, and Tab loses the place.
- **Note:** it works as `docs/API.md` section 17 says. Tab leaves the table on purpose, so that keyboard users are not caught in it; that can stay so while no editor is open. Niano decided on 2026-12-26: as a spreadsheet does, while an editor is open.

## BUG-011 Shift+Enter does not add a sort column in Firefox

- **Found:** 2026-12-26 on `85eb347`, by CI in Firefox. Chromium and WebKit are right. **Fixed** in `bff29e5`.
- **Steps:** in Firefox, on `/playground`, put the focus on the Role header and press Enter. Go to Team and press Shift+Enter.
- **Expected:** the rows are sorted by Role, then Team.
- **Actual:** they are sorted by Team alone.
- **Cause, likely:** `HeaderCell.tsx` reads `event.shiftKey` from the click that the key press makes. Firefox seems to leave Shift out of that click.
- **Evidence:** "Shift+Enter sorts by one more column" in `e2e/shortcuts.spec.ts`.

## BUG-012 Tab inside a date leaves the cell too early

- **Found:** 2026-12-26 on `e2ed06a` (PR 170, not merged then). It came with the change for BUG-010. **Fixed** in `fafd01d`.
- **Steps:** on `/docs/cell-types`, empty a Date cell and press F2. Type 1, Tab, 2, Tab, 2026: the browser's date field has a part for month, day and year.
- **Expected:** Jan 2, 2026 in that cell.
- **Actual:** the first Tab leaves the cell. The half date is dropped without a word, and "2" and "2026" go into the next two cells. In a cell that had a date, only the month changes.
- **Evidence:** "Tab goes through the parts of a date before it leaves the cell" in `e2e/shortcuts.spec.ts`.

## BUG-013 Keyboard page speaks of tables a phone does not show

- **Found:** 2026-12-26 on `616d097`. **Fixed** in `5b7210b` (PR 172).
- **Steps:** open `/docs/keyboard` at 390 px with touch.
- **Actual:** the text offers tables to try the keys on, and they are hidden.

## BUG-014 Cut headers on the Keyboard page

- **Found:** 2026-12-26 on `616d097`. **Fixed** in `3f6fc46` (PR 172).
- **Steps:** open `/docs/keyboard` at 1440 px and look at the Edit table.
- **Actual:** two column titles are cut off, with room to spare on the right.

## BUG-015 High contrast fields without an edge

- **Found:** 2026-12-26 on `3bd88c2` (PR 173). **Fixed** in `fe00266`.
- **Steps:** apply the High contrast preset in dark mode, then press Ctrl+F or open a column menu.
- **Actual:** the input fields are black on black.

## BUG-016 A second Tab leaves the table

- **Found:** 2026-12-26 on `f471dc1`, after Niano asked to check the Tab key.
- **Steps:** on `/playground`, type in a cell, press Tab, then Tab again.
- **Expected:** the next cell again, as in Excel. Niano chose this on 2026-12-26.
- **Actual:** the first Tab saves and moves right, the second leaves the table.
- **Evidence:** "Tab goes from cell to cell and on to the next row" in `e2e/shortcuts.spec.ts`.

## BUG-017 A second error in a row is not marked

- **Found:** 2026-12-26 on `53938b6` (0.4.0). Not in 0.3.0. **Fixed** in `73219a5`: the errors of a row are compared place by place.
- **Steps:** on `/docs/rows`, press "Add row". Paste "many" into Stock of the new row, then press Save.
- **Expected:** Name ("required") and Stock are both marked, as in 0.3.0.
- **Actual:** only Stock is. The error list has both, and Save stays blocked. It lasts until something else in the row changes.
- **Cause:** `sameList` in `components/GridRow.tsx`. The list of errors has holes for the cells without one, and `every` skips holes, so an error added to a row that has one is not seen as a change.
- **Evidence:** "a second error in a row is marked in its cell too" in `e2e/core-features.spec.ts`; `qa/0.4.0-53938b6/second-error-0.3.0.png` and `second-error-0.4.0.png`.

## BUG-018 The scrollbar falls behind the pointer

- **Found:** 2026-12-26 on `53938b6`. New: 0.3.0 has no such tables on the site, and 400,000 rows are right in both. **Fixed** in `9492bd4`: a jump moves by whole pixels. Two related cases too: the thumb follows when a filter is cleared, and a wheel scroll of more than 12,000 px is no longer taken as a jump.
- **Steps:** open `/playground?rows=1000000`, press on the scrollbar and drag it down slowly.
- **Expected:** the thumb stays under the pointer, and the end of the track is the last row.
- **Actual:** it moves about two thirds of the way. A drag past the bottom stopped at rows 797,000 to 898,000 and needs a second one.
- **Cause:** a jump makes a `shift` with a fraction (`scrolled` in `virtual/scale.ts`), so the table is 1 px higher or lower after each one, and Chromium then drops the next move. With `Math.round` around the shift, in a copy of the bundle, the drag was exact.
- **Evidence:** `e2e/scrollbar.spec.ts`; `qa/0.4.0-53938b6/1m-scrollbar-dragged-past-end.png`.

## BUG-019 No rows after the toolbar is shown or hidden

- **Found:** 2026-12-26 on `53938b6`. Not in 0.3.0. **Fixed** in `9492bd4`: the grid attaches to the new scroll container and keeps its position.
- **Steps:** render a `Grid` with `toolbar`, then with `toolbar={false}`, or the other way round. Changing `actions` or `renderActions` does the same.
- **Expected:** the rows stay.
- **Actual:** only the header is left, also after scrolling, resizing or showing the toolbar again. The draft is kept.
- **Cause:** the scroll container is another element then, but `useRowWindow` (`virtual/useRowWindow.ts`) attaches to the first one only. That one reports a height of 0.
- **Evidence:** `qa/0.4.0-53938b6/toolbar-off-0.3.0.png` and `toolbar-off-0.4.0.png`. No page of the site changes it, so it has no journey; it needs a test in `packages/react`.

## BUG-020 Typing in an editor scrolled away shows other rows

- **Found:** 2026-12-26 on `53938b6`, only in tables above the height limit. **Fixed** in `b7def9a`: a key in the editor brings its row back before the browser scrolls.
- **Steps:** on `/playground?rows=1000000`, scroll to the middle, press F2 on a name and type. Drag the scrollbar further down and type another letter.
- **Expected:** the grid goes back to the row of the editor.
- **Actual:** it goes to rows about 400,000 away. Nothing is lost: Enter saves to the right row and goes back to it.
- **Cause, likely:** the row of the editor stands at a place that is not its own (`place` in `virtual/rowWindow.ts`), and the browser scrolls there.
- **Evidence:** "typing in an editor that was scrolled away shows its row, in 1,000,000 rows" in `e2e/core-features.spec.ts`; `qa/0.4.0-53938b6/1m-editor-bar-typed.png`.

## BUG-021 A hidden table of 1,000,000 rows jumps on the first scroll

- **Found:** 2026-12-26 on `53938b6`, only in tables above the height limit. **Fixed** in `9492bd4`: attaching again keeps the position.
- **Steps:** put the grid in React's `<Activity>`, scroll to the middle, hide it, show it, and turn the wheel once.
- **Expected:** the next rows, as with 10,000 rows.
- **Actual:** from row 500,011 to row 214,294.
- **Cause:** `attach` in `virtual/rowWindow.ts` sets `shift` to 0 but keeps the scroll position.
- **Evidence:** a script with the packages; no page of the site uses `Activity`.

## BUG-022 An editor scrolled away comes back under the header

- **Found:** 2026-12-26 on `53938b6`. The same in 0.3.0. **Fixed** in `b7def9a`: a key in the editor brings it below the header first.
- **Steps:** with 100,000 rows, press F2 in the middle, scroll far down and type.
- **Expected:** the cell comes into view.
- **Actual:** its row stands behind the header: the typing cannot be seen.

## BUG-023 Uneven rows: a jump stops before the cell

- **Found:** 2026-12-26 on `53938b6`. The same in 0.3.0. **Fixed** in `b7def9a`: the cell is scrolled to again as the rows around it are measured, before they are painted.
- **Steps:** let long text wrap (`white-space: normal`), so that some rows are higher. Press Ctrl+End, step through Find, or call `form.goToCell`.
- **Expected:** the active cell is in view.
- **Actual:** it is active 100 to 400 px below the view. The next key often shows it.
- **Cause, likely:** `revealCell` scrolls once, before the new rows are measured.

## BUG-024 Undo and redo in a sorted table scroll to the old place

- **Found:** 2026-12-26 on `53938b6`. The same in 0.3.0. **Fixed** in `b7def9a`: the view scrolls once the row stands at its new place.
- **Steps:** sort 100,000 rows by a number, change it in the fourth row so that the row moves far down, then press Ctrl+Z, Ctrl+Y, Ctrl+Z.
- **Expected:** the view follows the active cell.
- **Actual:** after the redo the view stays at the top while the active cell is at row 94,000; after the next undo it is the other way round.

## BUG-025 The 1M button sticks out of the settings

- **Found:** 2026-12-26 on `53938b6`. New with the row counts of 0.4.0. **Fixed** in `87faf06`: 10,000 reads "10k". With another font a button still stuck out (CI, 2026-12-27); the buttons are now narrower and wrap when they do not fit.
- **Steps:** open `/playground` at 1366 or 1440 px and look at Rows.
- **Actual:** the last button ends 18 px outside its frame. On a phone it fits.
- **Evidence:** `qa/0.4.0-53938b6/rows-setting-overflow.png`.

## BUG-026 The doc comment of `GridColumnMeta` is gone

- **Found:** 2026-12-27 on `ffefb2c`. Not in 0.3.0; it came with `unique` (`92e5512`). **Fixed** in `326b9a8`: `GridUniqueOptions` stands above the comment. `tests/package-contract.test.ts` reads it from the built types.
- **Steps:** hover `GridColumnMeta` in an editor.
- **Expected:** its description, as in 0.3.0.
- **Actual:** nothing.
- **Cause:** `GridUniqueOptions` was put between the comment and its interface in `components/types.ts`.
- **Evidence:** a script that reads the packed declarations with TypeScript. It needs a test outside `e2e/`.

## BUG-027 The download bars do not stand on one line

- **Found:** 2026-12-27 on `ffefb2c`. New page. **Fixed** in `dfe1678`: the three downloads share their rows, so the names can wrap under one base line.
- **Steps:** open `/docs/performance` at 768 or 360 px and look at "A smaller download".
- **Expected:** three bars on one base line, so that their heights can be compared.
- **Actual:** the bar of AG Grid ends 20 px higher at 768 px and 40 px higher at 360 px.
- **Cause:** the bars are aligned by the end of their names, and "AG Grid Community 37.0.0" takes two or three lines there.
- **Evidence:** "the download bars stand on one line, also in a narrow window" in `e2e/performance.spec.ts`; `qa/0.4.0-ffefb2c/download-bars-360.png`.

## BUG-028 The "All rows" example reports a wrong error

- **Found:** 2026-12-27 on `ffefb2c`. New example. **Fixed** in `84d7ff1`: the example adds up numbers only, and the page and API section 54 say that the draft can hold values that are not valid yet.
- **Steps:** on `/docs/validation`, choose "All rows", click the first Share and press Delete. Or paste "abc".
- **Expected:** only that cell is wrong; 30 and 20 are not more than 100.
- **Actual:** the two others say "The shares add up to more than 100%".
- **Cause:** the example adds `row.share`, which is text then, so `+` joins the texts: "" + 30 + 20 is 3020. A form keeps invalid values, so the type `number` does not hold there. Users will copy this code; the page and `docs/API.md` section 54 do not warn of it.
- **Evidence:** "clearing a share does not say that the others add up to too much" in `e2e/core-features.spec.ts`; `qa/0.4.0-ffefb2c/validation-all-rows-delete.png`.

## BUG-029 One page too many is loaded after a sort

- **Found:** 2026-12-27 on `ffefb2c`. Not in 0.3.0. **Fixed** in `804c4fd`: the row window goes to the top at once, not at the next scroll event. Test in `server/server.test.tsx`.
- **Steps:** with `useGridServerData` and controlled `sorting`, scroll down, then change `sorting` from the app (a button, not the header).
- **Expected:** only the first page is loaded, as in 0.3.0 and after a click on the header.
- **Actual:** the page at the old place is loaded too, with the new order. The rows shown are right.
- **Cause, likely:** the window still says the old range in the render in which the sort changes, before it goes to the top.
- **Evidence:** a script with the packages; it needs a test in `packages/react`.

## BUG-030 A cleared number is refused in the words of a developer

- **Found:** 2026-12-27 on `ffefb2c`. The same in 0.3.0. **Fixed** in `28663ea`: it says "Invalid number", through `labels`; a column's own `validate` or `schema` keeps its message.
- **Steps:** on `/docs/validation`, choose "Built-in", press F2 on Qty, clear it and press Enter.
- **Expected:** "Invalid number", as for a paste or the Delete key.
- **Actual:** "Invalid input: expected number, received undefined". `labels` cannot translate it.
- **Evidence:** "a cleared number is refused in plain words" in `e2e/core-features.spec.ts`; `qa/0.4.0-ffefb2c/cleared-number-message.png`.

## BUG-031 An export with the same header twice

- **Found:** 2026-12-27 on `ffefb2c`. Rare: it needs three columns with names like these. **Fixed** in `27ef739`: such a column is written as `header [id]`. `csv/csv.test.ts` tries colliding headers and IDs.
- **Steps:** export and import with the columns `{ id: "a", header: "Price" }`, `{ id: "b", header: "Price" }` and `{ id: "z", header: "a" }`.
- **Expected:** the same rows, as `docs/API.md` section 23 promises.
- **Actual:** the header is `a,b,a` and the import is refused: more than one column for "a".
- **Cause:** `exportCsv` writes the ID for a shared header without checking that the ID leads back to the column.
- **Evidence:** a script with `packages/react/dist`; it needs a test there.

## BUG-032 The first edit with `within` in 1,000,000 rows

- **Found:** 2026-12-27 on `ffefb2c`. New feature. **Fixed** in `0e751be`: only the edited `unique` columns are mapped, so the paste above costs what the plain column alone costs, about 0.4 s in Node. An edit that needs the `within` column still takes 0.2 to 1.2 s with 1,000,000 rows, by the shape of the data; API section 54 says so.
- **Steps:** 1,000,000 rows, one column with `unique: { within: ["order", "sku"] }` and one with `unique`. Paste a value into a `unique` column.
- **Expected:** "a few hundred ms", as `docs/API.md` section 54 says.
- **Actual:** 1.1 to 1.4 s without a sign; 0.44 s with the plain `unique` column alone. Later edits take about 25 ms, and 100,000 rows less than 100 ms.
- **Idea:** say it in the docs.

## BUG-033 Firefox: the header scrolls away in very tall tables

- **Found:** 2026-12-27, CI's Firefox on `f8ae67b`. **Fixed:** the cap on the rows' height is 8,000,000px instead of 15,000,000px.
- **Steps:** in Firefox, open `/playground?rows=1000000` and go to the last row.
- **Actual:** past a scroll position of 8,947,848px (2^29 sixtieths of a pixel) the sticky header moves off with the rows, and Find and drag-selection miss their row.

## BUG-034 A far scroll right after the wheel

- **Found:** 2026-12-27, CI's Chromium on `f8ae67b`. **Fixed:** the wheel explains a scroll only as far as it turned.
- **Steps:** in 1,000,000 rows, turn the wheel and within half a second set the scroll position far away, as a drag of the scrollbar with no press reported does.
- **Actual:** the rows move by as many pixels as the scroll position did, so the table ends hundreds of thousands of rows from the thumb.

## BUG-035 Firefox: the mouse wheel loses part of a turn very far down

- **Found:** 2026-12-27, Firefox 162 under Xvfb, not on a real desktop. **Open.**
- **Steps:** in Firefox with its default smooth scrolling, turn a mouse wheel above a scroll position of about 1,118,481px (about 32,000 rows of 35px).
- **Expected:** the table moves as far as the wheel turned.
- **Actual:** part of the turn is lost: ten notches moved 420 to 820 of 1,020px. Trackpad deltas, the keyboard and dragging the scrollbar are not affected. Both ends stay reachable.
- **Evidence:** a plain hand-written virtualized table shows it too.

## BUG-036 A large sorted table shows the wrong order for a moment after a row is added, deleted or filtered

- **Found:** 2027-01-01 on `d94c167`. New with sorting in slices. **Fixed** on 2027-01-01.
- **Steps:** `/playground?rows=1000000`, sort by Email, tick a row and delete it. Or right-click a cell, "Filter by".
- **Expected:** the sorted order stays until the new one is ready, as `docs/API.md` section 22 says.
- **Actual:** the rows stand in the order of the data for 0.2 to 0.7 s, then the sorted order comes back.
- **Cause:** `orderOf` in `rowModel/model.ts` keeps the old order only when the number of rows and the filter are the same.
- **Evidence:** `qa/0.5.0-d94c167/delete-row-while-sorted-flash.png`.

## BUG-037 A row added to a large sorted table is not brought into view

- **Found:** 2027-01-01 on `d94c167`. New, from 50,000 rows; 10,000 rows are right. **Fixed** on 2027-01-01.
- **Steps:** `/playground?rows=100000`, sort by Email, scroll down, right-click a cell, "Insert row below" or "Duplicate row".
- **Expected:** the new row, at the end, is in view.
- **Actual:** the view jumps to an unrelated place and stays there. The new row is active but out of sight until the next key.
- **Cause, likely:** the scroll goes to the place the row has in the unsorted rows of BUG-036.
- **Evidence:** `qa/0.5.0-d94c167/Insert-row-below-sorted-1m.png`.

## BUG-038 A number with an exponent does not come back from a CSV file or a copy

- **Found:** 2027-01-01 on `d94c167`. 0.4.0 is right. **Fixed** on 2027-01-01.
- **Steps:** export and import `1.1102230246251565e-16` in a number column, or copy and paste it.
- **Expected:** the same number.
- **Actual:** it stays as text, with "Too many digits for a number".
- **Cause:** `losesDigits` in `cellTypes/numberFormat.ts` counts the digits of the exponent.

## BUG-039 Long text from Excel may fill the empty cells beside it

- **Found:** 2027-01-01 on `d94c167`, with HTML written by hand, not with Excel. New. **Fixed** on 2027-01-01.
- **Steps:** paste a block whose HTML has `<td colspan=3 style='mso-ignore:colspan'>`, which Excel writes for text that runs over empty cells.
- **Expected:** the empty cells stay empty.
- **Actual:** each gets the text, and the grid says "2 cells filled from merged cells".
- **Cause:** `fillMerged` in `clipboard/merged.ts` takes every `colspan` for a merged cell.

## BUG-040 A number in doubt is refused in the words of a developer

- **Found:** 2027-01-01 on `d94c167`. New. **Fixed** on 2027-01-01. Kind: ux.
- **Steps:** in a `vi-VN` amount column, paste `1.234` and `1,234.50` below each other.
- **Expected:** a reason, such as that `1.234` could be two numbers.
- **Actual:** `1.234` says "Invalid input: expected number, received string".

## BUG-041 "Undo paste" can undo an earlier edit instead of the paste

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01.
- **Steps:** change the name in row 1. Then paste into the last row its own name with one row more below it ("Name 007", newline, "lost"). The bar says "1 row left out". Press "Undo paste".
- **Expected:** the paste changed nothing, so there is no such button, or it changes nothing.
- **Actual:** the edit in row 1 is taken back. Redo brings it back.
- **Cause:** `writeEdits` records no undo step for a write without effect, but the bar only checks that `data` is what the paste wrote.
- **Evidence:** `qa/0.5.0-fcdd3dd/noop-paste-before-undo.png` and `noop-paste-after-undo.png`.

## BUG-042 With `pasteOverflow="addRows"` the paste bar misses errors in added rows, or does not show

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01.
- **Steps:** with `addRows`, paste at Amount of the last row: `5`, then `6` and `x`, then `7` and `y` (the first line has one cell, the others two; Num is a number column). Or paste three rows of three cells with a line break inside the first cell.
- **Expected:** a bar with 2 errors. In the second case "Pasted 9 cells", with all 3 errors.
- **Actual:** no bar in the first case. In the second "Pasted 5 cells · 1 has an error", and "Next error" never reaches the other two. Cells of read-only columns in added rows count as pasted too (3 pasted and 3 read-only reads "Pasted 5 cells · 3 read-only cells left out").
- **Cause:** `pasteText` in `GridCore.tsx` takes the width of all added rows from the first line of the text, split at the first line break.
- **Evidence:** `qa/0.5.0-fcdd3dd/added-rows-wrong-count.png`.

## BUG-043 A number in doubt becomes 250 đồng with F2 and Enter

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01.
- **Steps:** in a `vi-VN` VND column, paste `250,000`: "Could be two different numbers". Press F2, then Enter. Or type `250,000` in the cell.
- **Expected:** the same doubt as for a paste, or some sign.
- **Actual:** it is saved as 250 ₫ without a word, and the error is gone. Typing did this before too, but now opening the marked cell to check it is the usual next step.
- **Evidence:** `qa/0.5.0-fcdd3dd/vnd-doubt-after-f2-enter.png`.
- **Fixed part:** F2 and Enter keep the pasted text. Typing `250,000` by hand still reads as 250, as before 0.5.0.

## BUG-044 Undoing the delete of a row in a large sorted table jumps to the end

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01.
- **Steps:** `/playground?selectRows=1&rows=100000`, sort by Email, tick the second row, delete it, press Ctrl+Z. The same with 1,000,000 rows.
- **Expected:** the row is back and in view, as with 10,000 rows.
- **Actual:** the view goes to the last rows and stays there. The active cell is the restored row, at the top and out of view.
- **Cause, likely:** while the new order is worked out the row stands at the end, and the scroll goes there. The other side of BUG-037.
- **Evidence:** `qa/0.5.0-fcdd3dd/undo-delete-sorted-100000.png`.

## BUG-045 "Next error" skips errors once one is fixed, and does not start at the first after a second paste

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01.
- **Steps:** paste `x1` to `x4` down a number column. Press "Next error", type 5, press Enter, press "Next error". Or press it twice, paste again at the same cell, and press it.
- **Expected:** the second error. After the new paste, the first.
- **Actual:** the third error, both times. Fixing each one in turn skips every other error until the list wraps around.
- **Cause:** `PasteBar` counts a place in a list that gets shorter, and its `key` is the row of the first cell, which is the same for both pastes.

## BUG-046 A whole currency with three decimals does not come back from a CSV file

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01.
- **Steps:** export and import 250.125 in a `vi-VN` VND column. Or copy it and paste it after a reload or in another tab.
- **Expected:** the same number, as `core-features.md` promises for a CSV export.
- **Actual:** the text `250,125`, with "Could be two different numbers". Copy and paste on the same page is right. Rare: a stored VND or JPY amount with exactly three decimals and no more than three digits before them.
- **Cause:** the new rule for currencies without decimals in `notationDoubt`.

## BUG-047 After "Undo paste" or Close in the paste bar, the keyboard no longer works in the grid

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01.
- **Steps:** paste an invalid value, press "Undo paste" or ✕ with the mouse or with Enter, then press an arrow key, Ctrl+Z or Ctrl+Y.
- **Expected:** the focus is back on the active cell, and the key works.
- **Actual:** nothing happens: the focused button is gone and the focus is on the page.

## BUG-048 In a sorted table "Next error" goes in the order of the data

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01. Kind: ux.
- **Steps:** sort by Name from Z to A, paste `x1` to `x4` down a number column, press "Next error" four times.
- **Expected:** from the top down, as shown.
- **Actual:** it starts at the lowest error and goes up. With another sort the order looks random.

## BUG-049 Small things in the paste bar

- **Found:** 2027-01-01 on `fcdd3dd`. New. **Fixed** on 2027-01-01. Kind: ux.
- **Phone:** its buttons are 32px high on a touch screen; other buttons of the grid are 44px. At 390px the bar takes 89px, with "Undo paste" and ✕ on a second line.
- **Out of date:** after Discard it still says "Pasted 1 cell · 1 row left out". It also stays through a save and later edits, until it is closed. A later paste that is refused leaves the old bar and its "Undo paste" in place.
- **Jump:** the rows move down by 46px when it appears, and back when the last error is fixed.
- **Screen reader:** the `role="status"` element is added together with its text, which some screen readers do not announce. Not tried with one.
- **Evidence:** `qa/0.5.0-fcdd3dd/paste-bar-phone.png`.
- **Left as is:** the rows still move when the bar appears, and the status is added with its text.

## BUG-050 A message under the rows is out of view in a scrolled table

- **Found:** 2027-01-01 by the owner, on 0.4.0. **Fixed** on 2027-01-01. Kind: bug.
- **Actual:** right-click, Paste, with clipboard reading blocked: nothing seemed to happen. The message sat after the last row, and went after 3 seconds.
- **Now:** messages under the rows stick to the bottom of the view. The blocked-paste message stays until the next key or press.
- **Evidence:** `release-0.5.0/blocked-paste-message.png`.

## BUG-051 A paste of about 130,000 rows fails with nothing pasted

- **Found:** 2027-01-01 by the owner, on 0.4.0. **Fixed** on 2027-01-01. Kind: bug.
- **Actual:** Ctrl+V of 495,479 rows: "RangeError: Maximum call stack size exceeded", no message, no change. 130,000 rows failed too; 50,000 worked.
- **Cause:** `Math.max(...rows)` in `pasteTsv`. The same spread was in the fill series and in merging server rows.
- **Now:** 495,479 rows paste. Regression tests in `paste.test.ts` and `series.test.ts`.

## BUG-052 `pnpm test` is red

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** `pnpm test`.
- **Expected:** green.
- **Actual:** 1,940 pass and 2 fail: `tests/themes-contrast.test.ts` "uses no Tailwind palette value" (`--gridly-tag-tint: #6b7280`), and `apps/playground/app/docs/docs.test.tsx` "documents every theme token" (the theming page lacks `--gridly-tag-tint` and `--gridly-rating-fill`).
- **Fixed** in `b768dff`, checked in Chromium. 1,953 unit tests pass.

## BUG-053 A file address like `/\host` links to another site

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** in a `file` column, paste `/\example.org/x`, or add it in the file editor.
- **Expected:** "Invalid file address", as for `//example.org/x`. Section 42 allows only `http`, `https`, `blob:` and paths of your site.
- **Actual:** it is accepted without an error, and the link goes to `http://example.org/x`: browsers read `/\` as `//`.
- **Cause:** the `SAFE` pattern in `cellTypes/files.ts` refuses only a second `/`.
- **Evidence:** `qa/0.5.0-3af7870/file-backslash-link.png`.
- **Fixed** in `b768dff`, checked in Chromium.

## BUG-054 The "Contains" filter of a file column finds nothing

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** `filterable` file column whose rows hold `a.txt`. In the column menu, type `a.txt` under Contains and press Enter.
- **Expected:** the rows with that file.
- **Actual:** "No matching rows", for every name. `object` keeps every row that has a file.
- **Cause:** a plain string goes to `textFilter` in `rowModel/filter.ts`, which reads `String(cell)`, not the file names.
- **Evidence:** `qa/0.5.0-3af7870/file-filter-atxt.png`, `qa/0.5.0-3af7870/file-filter-object.png`.
- **Fixed** in `b768dff`, checked in Chromium.

## BUG-055 A typed file address is thrown away

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** in a `file` column without `upload`, press F2, type `https://example.org/report.pdf`, then click another cell. Or press "Done".
- **Expected:** the address is added, as other editors save on leaving, or a word says why not.
- **Actual:** the cell stays as it was. Nothing is said. Only Enter adds the address.
- **Evidence:** `qa/0.5.0-3af7870/file-address-typed.png`.
- **Fixed** in `b768dff`, checked in Chromium. An invalid address: BUG-066.

## BUG-056 The file editor cannot be used fully by keyboard

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** in a `file` column with `upload`, press F2 on a cell with a file, then Tab. Again with Shift+Tab. Add a file and press Enter.
- **Expected:** Tab reaches the remove buttons and "Done"; a key saves.
- **Actual:** the focus is on "Add files", and Tab or Shift+Tab leaves the editor for the next or previous cell, so neither a single file's remove button nor "Done" can be reached. Enter does not save. Tab does save what was uploaded.
- **Checked on `b768dff`:** partly fixed, still open. Tab reaches the buttons. Leaving by Tab and removing a file by key break: BUG-067 and BUG-068.

## BUG-057 A name with a comma splits in a person column

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** a person "Doe, Jane". Paste `Doe, Jane` (from a spreadsheet, no quotes) into a person column with `multiple`. Or copy the cell of a single person column and paste it there.
- **Expected:** that person, as in a single person column and in a multi-select.
- **Actual:** `["Doe","Jane"]`, "Not an option: Doe".
- **Cause:** `personType.parse` splits at commas before the whole-label fallback of the multi-select can see the text.
- **Evidence:** `qa/0.5.0-3af7870/person-comma-name.png`.
- **Fixed** in `b768dff`, checked in Chromium.

## BUG-058 A person column sorts by ID

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** people with IDs `u1` "Nguyễn Văn An", `u2` "Trần Thị Bình", `u3` "Alex Kim". Sort the single person column ascending.
- **Expected:** by name, Alex first, as the filter menu's "Sort A to Z" says.
- **Actual:** Nguyễn, Trần, Alex: the order of the hidden IDs. With `multiple` it sorts by name.
- **Evidence:** `qa/0.5.0-3af7870/person-sort-by-id.png`.
- **Fixed** in `b768dff`, checked in Chromium.

## BUG-059 With `allowNew`, the typed value is dropped

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** on a `select` with `allowNew`, type `Blocked` (the list shows "Add Blocked") and press Tab. Or click another cell.
- **Expected:** "Blocked" is saved, as with Enter, and as typing and Tab save in every text cell.
- **Actual:** the old value stays. Nothing is said.
- **Evidence:** `qa/0.5.0-3af7870/allownew-before-tab.png`.
- **Fixed** in `b768dff`, checked in Chromium. What it does to search text: BUG-070.

## BUG-060 Find misses what the cell shows

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New.
- **Steps:** press Ctrl+F in a table with a checkbox with `text: { checked: "Có", unchecked: "Không" }` and a number with `unit: "kg"`. Search `Có`, then `12 kg` for a cell that shows it.
- **Expected:** matches: section 44 says find looks at what the cell shows.
- **Actual:** "No matches".
- **Fixed** in `b768dff`, checked in Chromium. Replacing the words: BUG-071.

## BUG-061 Filters do not speak the words of the cell

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New. Kind: ux.
- **Steps:** filter a phone column by `0901 234`, a time column by `9:00 AM`, both as shown. Open the filter of the checkbox with words.
- **Expected:** matches; a checklist with "Có" and "Không".
- **Actual:** no rows (`0901234` and `09:00` work), and the checklist says "Checked" and "Unchecked". Section 42 says the time filter compares the stored text.
- **Evidence:** `qa/0.5.0-3af7870/checkbox-words-filter.png`.
- **Fixed** in `b768dff`, checked in Chromium.

## BUG-062 Typing a digit on a rating cell does nothing

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New. Kind: ux.
- **Steps:** click a rating cell and type `5`.
- **Expected:** 5 stars, or the editor opens with 5, as typing does on other cells and in a spreadsheet.
- **Actual:** nothing. After F2 the digit works.
- **Fixed** in `b768dff`, checked in Chromium. Above `max: 9`: BUG-069.

## BUG-063 Two people with the same name look the same

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New. Kind: ux.
- **Steps:** two "Alex Kim" with different email addresses. Open the person editor, or type `alex2@`.
- **Expected:** the address is shown for a shared name, and search finds it.
- **Actual:** two identical lines, and "No matches" for the address.
- **Evidence:** `qa/0.5.0-3af7870/person-same-names.png`.
- **Fixed** in `b768dff`, checked in Chromium.

## BUG-064 The file editor looks unstyled

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New. Kind: ux.
- **Steps:** open a file editor, also on a phone with touch (Pixel 7 emulation).
- **Expected:** buttons like the rest of the grid, 44px on touch.
- **Actual:** the browser's grey buttons, and "Add files" as underlined text. On the phone the remove button is 24 by 21px and "Done" 48 by 21px. Rating icons in the editor are 19 by 22px.
- **Evidence:** `qa/0.5.0-3af7870/file-editor-phone.png`.
- **Fixed** in `b768dff`, checked in Chromium.

## BUG-065 Small things in the new cell types

- **Found:** 2027-01-01 on `3af7870` (new cell types, not released). New. Kind: ux.
- A rating with `max: 100` (or a narrow column): the editor spills over the cells beside it, and the far icons are out of reach.
- A pasted duration `999999999999999999999h` shows as `1e+21:00:20`.
- Drag to fill does not count on from two times (09:00, 09:15 repeats), as it does for dates and durations.
- An `avatar` address that fails shows a broken picture, not the initials.
- `domains: []` gives "Use an address at " with nothing after it.
- **Evidence:** `qa/0.5.0-3af7870/rating-100-editor.png`.
- **Checked on `b768dff`:** fixed, except filling times, which is left so on purpose.

## BUG-066 An invalid typed file address is saved unseen

- **Found:** 2027-01-01 on `b768dff`. New.
- **Steps:** file column without `upload`: F2 on an empty cell, type `report.pdf`, click another cell.
- **Expected:** the address is kept where it can be seen and is marked, as other cells do with an invalid value, or refused.
- **Actual:** the row holds `[{"url": "report.pdf"}]`, but the cell is empty, has no error and the bar says "No changes". With a good file in the list the cell is marked, and the bad entry is still not shown.
- **Evidence:** `qa/0.5.0-b768dff/v-invalid-address.png`.

## BUG-067 Tab out of the file editor loses the keyboard

- **Found:** 2027-01-01 on `b768dff`. New.
- **Steps:** F2 on a file cell, then Tab until past "Done" (two presses).
- **Expected:** the next cell, as from every other editor.
- **Actual:** the files are saved, but the focus is on the page, so arrows and Tab no longer work in the grid. Shift+Tab past the first control of the URL editor goes to a header button. Before `b768dff`, Tab moved to the next cell.

## BUG-068 Removing a file by key leaves the editor stuck open

- **Found:** 2027-01-01 on `b768dff`. New.
- **Steps:** F2 on a file cell, Shift+Tab to the remove button, press Enter or Space.
- **Expected:** the file leaves the list and the focus stays in the editor.
- **Actual:** the focus is on the page. Escape does nothing, and a click or double-click on another cell neither closes nor saves the editor. Only a click inside it helps.
- **Evidence:** `qa/0.5.0-b768dff/v-stuck-editor.png`.

## BUG-069 A rating above 9 cannot be typed

- **Found:** 2027-01-01 on `b768dff`. New.
- **Steps:** a rating with `max: 100`: type `42` on the cell and press Enter. Type `100` on an empty cell. With `max: 10`, type `10`.
- **Expected:** 42, 100 and 10.
- **Actual:** only the last digit counts: 42 gives 2, and 100 leaves the empty cell. Typing now opens the editor, so a value changes without a word.

## BUG-070 With `allowNew`, search text is saved as a new value

- **Found:** 2027-01-01 on `b768dff`. New.
- **Steps:** a `multiselect` with `allowNew`: F2, type `don`, click the option "Done", click another cell.
- **Expected:** "Done" is added.
- **Actual:** "Done" and a new value "don". In a `select`, typing `do` and Enter picks "To do", but `do` and Tab saves a new value "do".

## BUG-071 Replace does nothing to checkbox words

- **Found:** 2027-01-01 on `b768dff`. New. Kind: ux.
- **Steps:** checkbox with words. Ctrl+F `Không`, replace with `Có`, "Replace all".
- **Expected:** the 4 matches change, or a reason why not.
- **Actual:** "0 cells replaced". `replaceInCell` skips every boolean.

## BUG-072 A PDF preview opened from the file editor closed the editor

- **Found:** 2027-01-02 on `e96adbc`. Fixed.
- **Steps:** a file cell, F2, click a PDF, click in the viewer. The editor saved and closed.

## BUG-073 After a preview the focus stayed on the file link

- **Found:** 2027-01-02 on `e96adbc`. Fixed.
- **Steps:** click a file, Escape, then Delete (no undo after it) or Tab (left the grid).

## BUG-074 The preview started on "Open", so Enter opened a tab

- **Found:** 2027-01-02 on `e96adbc`. Fixed.

## BUG-075 Escape does nothing inside the PDF viewer

- **Found:** 2027-01-02 on `e96adbc`. Open, kind: ux. The keys go to the viewer, not to the page; × and a click beside the box close.

## BUG-076 Long file names, small links and a scrolling page in the preview

- **Found:** 2027-01-02 on `e96adbc`. Fixed. A long name at 390px became a narrow column, "Open" and "Download" were 20px high on touch, and the page behind scrolled.

## BUG-077 A PDF that is gone framed the server's error page

- **Found:** 2027-01-02 on `e96adbc`. Fixed for a 404 or 410 answer to `HEAD`.
