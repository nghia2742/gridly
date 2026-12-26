# Findings

Bugs and UX problems found while testing, newest number last. How to record one: `docs/agents/qa.md`. Screenshots are in the project folder `qa/`.

| ID | Kind | Status | In short |
|---|---|---|---|
| F-001 | bug | fixed | After an edit, a paste or an undo, copy, cut and Delete do nothing |
| F-002 | bug | fixed | Dead link from the rows page to the API reference |
| F-003 | ux | fixed | Selecting the rows of all pages shows no count |
| F-004 | ux | open | On a small laptop the playground shows one row of the table |
| F-005 | ux | open | Discard and Reset table drop every edit in one click, and Undo cannot bring them back |
| F-006 | ux | open | The Controlled state page does not have the shared page structure |
| F-007 | ux | open | "Row selection need Gridly 0.3.0" beside the StackBlitz button |

## F-001 Copy, cut and Delete do nothing after an edit

- **Found:** 2026-12-26 on `d1c0d87`. Copy also fails on the live 0.2.0 site. **Fixed** in `189c7cf`: these keys act on the active cell when nothing is selected. Checked for all three keys after an edit, a paste and an undo.
- **Steps:** on `/playground`, copy "Priya Shah". Click the first name, type "New name", press Enter, then Ctrl+C. Click another name and press Ctrl+V.
- **Expected:** "New name" is pasted, as in Excel.
- **Actual:** "Priya Shah" is pasted. The edited cell still has its frame, but the selection was reset, so Ctrl+C did nothing and said nothing. The same happens after a paste and after an undo, and with Ctrl+X and Delete.
- **Why it matters:** the user pastes old data without noticing.
- **Cause:** the copy, cut and Delete branches of `GridCore.tsx` stop when no cell is selected. They could use the active cell. `docs/API.md` section 20 has to change with it.
- **Evidence:** `qa/0.3.0-d1c0d87/copy-after-edit.png`; three journeys in `e2e/core-features.spec.ts`.

## F-002 Dead link on the rows page

- **Found:** 2026-12-26 on `d1c0d87`. **Fixed** together with this file.
- **Steps:** on `/docs/rows`, click "API reference" near the end.
- **Actual:** it pointed to `#grid-props`, which does not exist; the section is `#props`.
- **Evidence:** `e2e/site-links.spec.ts`.

## F-003 No count after selecting the rows of all pages

- **Found:** 2026-12-26 on `d1c0d87`. **Fixed** in `189c7cf`: the bar says "48 rows selected" and has a button to clear.
- **Steps:** on `/docs/pagination`, tick the box in the header, then "Select all 48 rows".
- **Expected:** "48 rows selected", with a way to clear it.
- **Actual:** the button disappears and nothing else changes. It looks the same as 10 selected rows.
- **Evidence:** `qa/0.3.0-d1c0d87/select-all-pages-no-count.png`, and fixed `qa/0.3.0-189c7cf/select-all-pages-fixed.png`.

## F-004 Little of the table on a small laptop

- **Found:** 2026-12-26 on `d1c0d87`.
- **Steps:** open `/playground` at 1366 × 720.
- **Actual:** the first row starts at 671 px, so one row is in view, and 6 at a height of 900. The settings are open and two rows of buttons follow.
- **Idea:** start the settings closed below a height of about 800 px, as on a phone. The new menu bar also saves a row. Checked again on `189c7cf`, with the menu bar: 668 px, still one row.
- **Evidence:** `qa/0.3.0-d1c0d87/playground.png` (at 1440 × 1000).

## F-005 Discard and Reset table cannot be taken back

- **Found:** 2026-12-26 on `189c7cf`.
- **Steps:** on `/playground`, edit three cells and press Discard. Then press Undo. Do the same with Reset table.
- **Expected:** a click by mistake can be undone, as in a spreadsheet.
- **Actual:** all edits are gone at once. After Discard, Undo still looks ready, but a press changes nothing, says nothing and turns it grey. After Reset table it is grey right away. In a narrow bar both are only an icon: a cross next to Save, and a round arrow that looks like "reload".
- **Idea:** make Discard one undo step. That also gives the Undo button something to do.
- **Evidence:** `qa/0.3.0-189c7cf/reset-before.png` and `reset-after.png`.

## F-006 Controlled state has the old page structure

- **Found:** 2026-12-26 on `189c7cf`.
- **Steps:** compare `/docs/controlled-state` with `/docs/rows`.
- **Expected:** the shared structure: demo first, "How to use it", "Options", "Good to know".
- **Actual:** "Try it", "State domains and props", "Examples", "Edge cases".
- **Evidence:** `qa/0.3.0-189c7cf/controlled-state-old-frame.png`.

## F-007 Grammar beside the StackBlitz button

- **Found:** 2026-12-26 on `189c7cf`.
- **Steps:** open `/playground?selectRows=1&rows=100`.
- **Expected:** "Row selection needs Gridly 0.3.0."
- **Actual:** "Row selection need Gridly 0.3.0." `stackblitz-project.ts:33` always writes "need". It goes away once 0.3.0 is out, but comes back with the next version.
