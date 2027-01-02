# Core features that must not change

What Gridly promises its users, and the test that proves it. A change that makes a line untrue is a regression, unless Niano approved it. How to use this file: `docs/agents/qa.md`.

Last checked in full: 2026-12-27, with 0.4.0 at `ffefb2c` (before release). 1,789 unit tests and 218 journeys passed in Chromium. Firefox and WebKit ran in CI, which has run Chromium only since 2027-01-01. Open findings of that round: BUG-026 to BUG-032 in `docs/qa/findings.md`.

Every keyboard shortcut is in `docs/qa/shortcuts.md`.

`tests/qa-ledger.test.ts` checks that every proof below exists and runs.

## Move and select

| Promise | Proof |
|---|---|
| A click makes a cell active, and the arrow keys move it | `e2e/keyboard.spec.ts › a click makes the cell active and arrow keys move it` |
| Shift+Arrow extends the selection | `e2e/keyboard.spec.ts › Shift+Arrow extends a range from the active cell` |
| A long press and a drag select by touch, a swipe only scrolls | `e2e/touch.spec.ts › a long press then a drag selects a range without scrolling the grid` |

## Edit

| Promise | Proof |
|---|---|
| F2 edits, Enter saves, and the cell is marked as changed | `e2e/keyboard.spec.ts › F2 edits a cell, Enter commits it and the cell is marked as changed` |
| While typing, Enter saves and goes down, Tab saves and goes right | `e2e/shortcuts.spec.ts › Enter and Tab save and go on to the next cell, with Shift the other way` |
| On a selected cell, Tab goes to the next one and on to the next row; Escape, then Tab leaves | `e2e/shortcuts.spec.ts › Tab goes from cell to cell and on to the next row` |
| Escape cancels and keeps the cell active | `e2e/keyboard.spec.ts › Escape cancels an edit and keeps the cell active` |
| Typing on a cell replaces its value | `e2e/ime.spec.ts › typing a letter on the active cell opens the editor and keeps the letter` |
| Vietnamese typing keeps the whole word | `e2e/ime.spec.ts › Vietnamese Telex composition on a cell opens the editor and the composed text stays` |
| Going to another page saves the open editor | `e2e/core-features.spec.ts › going to another page keeps what was typed` |

## Copy, paste, fill

| Promise | Proof |
|---|---|
| Copy writes text a spreadsheet reads | `e2e/clipboard.spec.ts › copy puts a range on the clipboard as tab-separated text` |
| Copy takes the active cell after an edit, never older text | `e2e/toolbar.spec.ts › after an edit, copy takes the cell Enter moved to, or the edited one above it` |
| Cut copies and clears | `e2e/clipboard.spec.ts › cut copies the cell and clears it` |
| A block from a spreadsheet fills several cells | `e2e/clipboard.spec.ts › a block copied from a spreadsheet fills several cells in one step` |
| All 19 demo columns, of every cell type, paste back the value they copied | `e2e/core-features.spec.ts › every cell type pastes the value it copied` |
| A paste keeps invalid values and marks them | `e2e/form.spec.ts › a pasted block with errors keeps them, lists them and blocks the save` |
| A paste longer than the page goes on to the next | `e2e/pagination.spec.ts › a paste continues on the next page, and one undo takes it back` |
| The fill handle copies one value down | `e2e/history.spec.ts › a drag on the fill handle copies a value down and undoes in one step` |
| Filling 10 and 20 goes on with 30 | `e2e/core-features.spec.ts › filling two numbers counts on` |

## Menu bar and right-click menu

| Promise | Proof |
|---|---|
| The bar shrinks in a narrow window and grows back | `e2e/toolbar.spec.ts › labels and buttons come back when the window grows again` |
| Ticked rows get their own bar | `e2e/toolbar.spec.ts › ticked rows have the bar to themselves` |
| The right-click menu copies and pastes | `e2e/toolbar.spec.ts › the right-click menu copies and pastes a cell` |

## Undo

| Promise | Proof |
|---|---|
| Undo and redo step through edits with the keyboard | `e2e/history.spec.ts › undo and redo step through edits with the keyboard` |
| One undo takes back a whole paste | `e2e/bulk-edit.spec.ts › one undo takes back a whole paste, errors included` |
| Undoing everything gives the first table back, also when sorted and with new rows | `e2e/core-features.spec.ts › undoing every step gives the first table back` |
| Undo and redo still work on a row the server gave its ID | `e2e/core-features.spec.ts › undo and redo follow a new row to its real ID` |

## Rows, sort, filter, find

| Promise | Proof |
|---|---|
| A header sorts, and a second click turns it around | `e2e/table.spec.ts › sorting reorders the rows and a second click reverses them` |
| An edit in a sorted table lands on the right row | `e2e/table.spec.ts › an edit made while sorted lands on the right row and undoes cleanly` |
| A filter keeps the matching rows | `e2e/table.spec.ts › a column filter keeps only matching rows and clearing it brings them back` |
| Rows can be added, deleted, taken back and saved, and a new row starts without errors | `e2e/rows.spec.ts › insert, paste an invalid value, fix it, delete, undo and submit` |
| Replace all is one undo step | `e2e/find.spec.ts › replaces every match as one undo step` |

## Save

| Promise | Proof |
|---|---|
| Errors block the save, and each can be reached and fixed | `e2e/bulk-edit.spec.ts › Phase 2 exit: paste a block with errors, go to each error, fix it and save once` |
| A column that must be filled in shows a `*`, and refuses an empty cell | `e2e/required.spec.ts › a column that must be filled in has a * and refuses an empty cell` |
| A value that has to be unique is marked on every row that has it, blocks the save, and one undo clears it | `e2e/core-features.spec.ts › a value that has to be unique blocks the save on both rows, and one undo clears it` |
| Discard puts the first values back | `e2e/form.spec.ts › Discard puts the original values back` |
| Discard is one undo step | `e2e/discard.spec.ts › Discard is one step: Undo brings every change back, Redo drops it again` |
| Good rows are saved, refused ones stay, and a reload keeps them | `e2e/saving.spec.ts › saves the good rows, keeps the refused ones, and restores them after a reload` |
| Changes on several pages are saved together | `e2e/pagination.spec.ts › changes on two pages are saved together` |
| Edits to server rows survive scrolling and sorting | `e2e/server-data.spec.ts › scrolls far, edits, sorts, comes back and submits` |
| A CSV export imports as the same table | `e2e/core-features.spec.ts › an exported CSV imports as the same table` |
| A CSV file with its columns in another order imports into the right ones | `e2e/csv.spec.ts › a CSV file with reordered columns imports by header name` |

## Speed, phone and docs

| Promise | Proof |
|---|---|
| 10,000 rows, only those in view in the DOM | `e2e/playground.spec.ts › only the visible rows of the 10,000 are in the DOM` |
| A paste of 5,000 cells stays fast | `e2e/paste-performance.spec.ts › pasting 5,000 cells into 10,000 rows` |
| On a phone the playground shows its table on the first screen | `e2e/phone.spec.ts › the playground shows its table on the first screen, with the settings closed` |
| No link on the site is dead, and every anchor exists | `e2e/site-links.spec.ts › every link inside the site has a target` |
