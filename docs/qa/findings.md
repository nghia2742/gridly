# Findings

Bugs and UX problems found while testing, newest number last. How to record one: `docs/agents/qa.md`. Screenshots are in the project folder `qa/`.

| ID | Kind | Status | In short |
|---|---|---|---|
| F-001 | bug | open | After an edit, a paste or an undo, copy, cut and Delete do nothing |
| F-002 | bug | fixed | Dead link from the rows page to the API reference |
| F-003 | ux | open | Selecting the rows of all pages shows no count |
| F-004 | ux | open | On a small laptop the playground shows one row of the table |

## F-001 Copy, cut and Delete do nothing after an edit

- **Found:** 2026-12-26 on `d1c0d87`. Copy also fails on the live 0.2.0 site.
- **Steps:** on `/playground`, copy "Priya Shah". Click the first name, type "New name", press Enter, then Ctrl+C. Click another name and press Ctrl+V.
- **Expected:** "New name" is pasted, as in Excel.
- **Actual:** "Priya Shah" is pasted. The edited cell still has its frame, but the selection was reset, so Ctrl+C did nothing and said nothing. The same happens after a paste and after an undo, and with Ctrl+X and Delete.
- **Why it matters:** the user pastes old data without noticing.
- **Cause:** the copy, cut and Delete branches of `GridCore.tsx` stop when no cell is selected. They could use the active cell. `docs/API.md` section 20 has to change with it.
- **Evidence:** `qa/0.3.0-d1c0d87/copy-after-edit.png`; three `test.fail` journeys in `e2e/core-features.spec.ts`.

## F-002 Dead link on the rows page

- **Found:** 2026-12-26 on `d1c0d87`. **Fixed** together with this file.
- **Steps:** on `/docs/rows`, click "API reference" near the end.
- **Actual:** it pointed to `#grid-props`, which does not exist; the section is `#props`.
- **Evidence:** `e2e/site-links.spec.ts`.

## F-003 No count after selecting the rows of all pages

- **Found:** 2026-12-26 on `d1c0d87`.
- **Steps:** on `/docs/pagination`, tick the box in the header, then "Select all 48 rows".
- **Expected:** "48 rows selected", with a way to clear it.
- **Actual:** the button disappears and nothing else changes. It looks the same as 10 selected rows.
- **Evidence:** `qa/0.3.0-d1c0d87/select-all-pages-no-count.png`.

## F-004 Little of the table on a small laptop

- **Found:** 2026-12-26 on `d1c0d87`.
- **Steps:** open `/playground` at 1366 × 720.
- **Actual:** the first row starts at 671 px, so one row is in view, and 6 at a height of 900. The settings are open and two rows of buttons follow.
- **Idea:** start the settings closed below a height of about 800 px, as on a phone. The new menu bar also saves a row. Check again when it is in.
- **Evidence:** `qa/0.3.0-d1c0d87/playground.png` (at 1440 × 1000).
