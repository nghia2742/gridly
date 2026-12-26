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
