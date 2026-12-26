# Keyboard shortcuts

Every shortcut, and the test that proves it. The IDs are those of `apps/playground/components/docs/shortcuts.ts`, the list shown on `/docs/keyboard`. `tests/qa-ledger.test.ts` fails when a shortcut of that list has no line here, or when a proof is gone.

A new shortcut needs a line and a real key press in a browser. Test it with nothing selected, at the edges, in an open editor, and right after an edit, a paste and an undo.

## On the page

| ID | Keys | Proof |
|---|---|---|
| `move` | Arrow keys | `e2e/keyboard.spec.ts › a click makes the cell active and arrow keys move it` |
| `move` | Arrow keys at the edges | `e2e/shortcuts.spec.ts › arrow keys stop at the edges` |
| `extend` | Shift + Arrow keys | `e2e/keyboard.spec.ts › Shift+Arrow extends a range from the active cell` |
| `jump` | Ctrl + Arrow keys | `e2e/shortcuts.spec.ts › Ctrl+Arrow goes to the edge` |
| `ends` | Home, End | `e2e/shortcuts.spec.ts › Home and End go to the ends of the row` |
| `ends` | Shift with the jump keys | `e2e/shortcuts.spec.ts › Shift with Home, End, Ctrl+Arrow and Page Down selects up to there` |
| `corners` | Ctrl + Home, Ctrl + End | `e2e/shortcuts.spec.ts › Ctrl+Home and Ctrl+End go to the corners of the grid` |
| `page` | Page Up, Page Down | `e2e/shortcuts.spec.ts › Page Down and Page Up move one screen and come back` |
| `all` | Ctrl + A | `e2e/shortcuts.spec.ts › Ctrl+A selects every cell of the grid and no text of the page` |
| `row` | Shift + Space | `e2e/row-selection.spec.ts › Shift+Space selects the row of the active cell` |
| `down` | Enter | `e2e/shortcuts.spec.ts › Enter moves down a row` |
| `down` | Shift + Enter | `e2e/shortcuts.spec.ts › Shift+Enter on a cell goes up` |
| `enter` | Tab | `e2e/shortcuts.spec.ts › Tab goes into the cells, back to the active one, and out` |
| `across` | Tab, Shift + Tab on a cell | `e2e/shortcuts.spec.ts › Tab goes from cell to cell and on to the next row` |
| `clear` | Escape | `e2e/shortcuts.spec.ts › Escape clears the selection and the active cell` |
| `open` | F2 | `e2e/keyboard.spec.ts › F2 edits a cell, Enter commits it and the cell is marked as changed` |
| `type` | Any character | `e2e/ime.spec.ts › typing a letter on the active cell opens the editor and keeps the letter` |
| `tick` | Space | `e2e/shortcuts.spec.ts › Space ticks a checkbox cell and types in a text cell` |
| `empty` | Delete, Backspace | `e2e/shortcuts.spec.ts › Delete and Backspace empty the selected cells in one undo step` |
| `rowMenu` | Shift + F10 | `e2e/rows.spec.ts › the row menu works by keyboard` |
| `rowMenu` | Menu key | `e2e/shortcuts.spec.ts › the menu key opens the right-click menu` |
| `link` | Ctrl + Enter | `e2e/shortcuts.spec.ts › Ctrl+Enter opens the address of a link cell` |
| `save` | Enter in an editor | `e2e/shortcuts.spec.ts › Enter keeps an invalid value open, Tab saves and leaves` |
| `save` | Enter, Shift + Enter in an editor | `e2e/shortcuts.spec.ts › Enter and Tab save and go on to the next cell, with Shift the other way` |
| `leave` | Tab in an editor | `e2e/shortcuts.spec.ts › Enter and Tab save and go on to the next cell, with Shift the other way` |
| `leave` | Tab in a date | `e2e/shortcuts.spec.ts › Tab goes through the parts of a date before it leaves the cell` |
| `cancel` | Escape in an editor | `e2e/keyboard.spec.ts › Escape cancels an edit and keeps the cell active` |
| `newline` | Alt + Enter, Shift + Enter | `e2e/shortcuts.spec.ts › Alt+Enter and Shift+Enter start a new line in a long text` |
| `option` | Up, Down in a list of options | `e2e/shortcuts.spec.ts › arrows, Space, Enter and Escape work in a list of options` |
| `optionPage` | Page Up, Page Down in a list of options | `e2e/shortcuts.spec.ts › arrows, Space, Enter and Escape work in a list of options` |
| `optionTick` | Space in a list of options | `e2e/shortcuts.spec.ts › arrows, Space, Enter and Escape work in a list of options` |
| `optionDone` | Enter in a list of options | `e2e/shortcuts.spec.ts › arrows, Space, Enter and Escape work in a list of options` |
| `copy` | Ctrl + C | `e2e/clipboard.spec.ts › copy puts a range on the clipboard as tab-separated text` |
| `cut` | Ctrl + X | `e2e/clipboard.spec.ts › cut copies the cell and clears it` |
| `paste` | Ctrl + V | `e2e/clipboard.spec.ts › a block copied from a spreadsheet fills several cells in one step` |
| `undo` | Ctrl + Z | `e2e/history.spec.ts › undo and redo step through edits with the keyboard` |
| `redo` | Ctrl + Shift + Z, Ctrl + Y | `e2e/history.spec.ts › undo and redo step through edits with the keyboard` |
| `find` | Ctrl + F | `e2e/shortcuts.spec.ts › Enter and Shift+Enter step through the matches of a search` |
| `next` | Enter in Find | `e2e/shortcuts.spec.ts › Enter and Shift+Enter step through the matches of a search` |
| `previous` | Shift + Enter in Find | `e2e/shortcuts.spec.ts › Enter and Shift+Enter step through the matches of a search` |
| `closeFind` | Escape in Find | `e2e/shortcuts.spec.ts › Enter and Shift+Enter step through the matches of a search` |
| `header` | Tab in the headers | `e2e/shortcuts.spec.ts › Tab stops at the sort and menu buttons of each header` |
| `sort` | Enter, Space on a header | `e2e/shortcuts.spec.ts › Enter and Space sort by a column` |
| `sortMore` | Shift + Enter on a header | `e2e/shortcuts.spec.ts › Shift+Enter sorts by one more column` |
| `menu` | Enter, Space on the three dots | `e2e/shortcuts.spec.ts › Enter and Space open the column menu, Escape closes it` |
| `apply` | Enter in a filter field | `e2e/shortcuts.spec.ts › Enter in a filter field applies it` |
| `close` | Escape in the column menu | `e2e/shortcuts.spec.ts › Enter and Space open the column menu, Escape closes it` |
| `close` | Escape in All columns | `e2e/columns.spec.ts › a column hides from its menu, keyboard movement skips it, and the list brings it back` |
| `drag` | Escape in a fill | `e2e/shortcuts.spec.ts › a fill` |
| `drag` | Escape in a resize | `e2e/shortcuts.spec.ts › a resize` |
| `drag` | Escape in a column move | `e2e/shortcuts.spec.ts › a column move` |

## Not on the page

| Keys | Proof |
|---|---|
| Command on a Mac | `e2e/shortcuts.spec.ts › the Command key works like Ctrl` |
| Arrows, Home, End in the menu bar | `e2e/shortcuts.spec.ts › arrows, Home and End move along the menu bar` |
| Left, Right, Tab in the right-click menu | `e2e/shortcuts.spec.ts › the menu key opens the right-click menu` |
| Keys typed in a field stay in the field | `e2e/shortcuts.spec.ts › a field outside the cells keeps its own keys` |
| Keys while an input method composes | `e2e/ime.spec.ts › Chinese composition on a cell: arrows inside a composition do not move the grid` |
