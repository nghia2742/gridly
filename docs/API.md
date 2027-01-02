# Gridly — Public API

> This document describes the public API as it is implemented today. It is not frozen: until 1.0, a minor version (0.1 → 0.2) can change it; see `CHANGELOG.md`. Update this document together with any change to the API.

## 1. Design goals

- Type-safe row and column definitions.
- Stable row identity.
- Consumer-friendly configuration.
- Custom renderers and editors.
- Controlled and uncontrolled modes with explicit behavior.
- No requirement to use Next.js, Tailwind, shadcn/ui, or a particular router.

## 2. Basic usage

```tsx
import { Grid } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";

type User = {
  id: string;
  name: string;
  age: number;
};

const columns = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "age", accessorKey: "age", header: "Age" },
];

function UsersGrid({ users }: { users: User[] }) {
  return (
    <Grid<User>
      data={users}
      columns={columns}
      getRowId={(row) => row.id}
      onSubmit={({ changedRows }) => {
        // Save the changed rows. Without an editable column the grid is read-only.
      }}
    />
  );
}
```

Only `id` is required in a column definition. A column is read-only until it sets `editable: true`. The full column type is `GridColumnDef` in `packages/react/src/components/types.ts`.

## 3. Component options

`Grid` accepts these props:

| Props | Documented in |
| --- | --- |
| `data`, `columns`, `getRowId`, `className`, `overscan`, `rowHeight`, `height` | Section 14 |
| `aria-label`, `aria-labelledby` | Section 16 |
| `columnVirtualization`, `columnOverscan` | Section 14 (column virtualization) |
| `onSubmit`, `actions`, `renderActions` | Section 36 |
| `createRow`, `pasteOverflow`, `setRowId` | Section 41 |
| `toolbar` | Section 52 |
| `rowMenu` | Section 53 |
| `find` | Section 44 |
| `selectableRows`, `renderSelectionActions` | Section 45 |
| `persistDraft`, `warnOnLeave` | Section 49 |
| `loading`, `emptyState` | Section 47 |
| `manualSorting`, `manualFiltering` | Section 50 |
| `server` | Only through `useGridServerData(...)` (section 50) |
| `labels` | Section 48 |
| `form`, `onDataChange` | Only through `useGridForm(...).gridProps` (section 30); section 36 says why you do not pass them yourself |
| `pageSizeOptions`, `renderPagination` | Section 51 |
| `activeCell`, `cellSelection`, `sorting`, `columnFilters`, `columnSizing`, `columnPinning`, `columnOrder`, `columnVisibility`, `rowSelection`, `pagination`, each with its `default*` and `on*Change` props | Section 26 |

There are no grid-wide switches for editing, sorting, filtering or the clipboard. `find={false}` turns off find and replace, `rowMenu={false}` the right-click menu and `toolbar={false}` the toolbar. Editing, sorting, filtering, pinning, hiding, resizing and reordering are set per column with `editable`, `sortable`, `filterable`, `pinnable`, `hideable`, `resizable` and `reorderable`.

Only add an option when its behavior, default, and controlled/uncontrolled semantics are documented.

With an editable column, every edit goes into a draft and reaches you through `onSubmit` (section 36). Without one, the grid is read-only.

## 4. Controlled and uncontrolled behavior (GRID-023)

Implemented in GRID-023 (full prop/type contract in section 26). The controllable state domains are `activeCell`, `cellSelection`, `sorting`, `columnFilters`, `columnSizing`, `columnPinning`, `columnOrder`, `columnVisibility`, `rowSelection` and `pagination`:
- **Controlled:** pass the domain's prop (any defined value, including `null` or `[]`). The consumer's prop is authoritative; Gridly never writes an internal copy and only proposes the next complete value through the matching `on<Domain>Change` callback. If the consumer rejects or delays the update, the UI remains on the controlled prop value.
- **Uncontrolled:** omit the controlled prop; Gridly owns internal state seeded from the matching `default<Domain>` prop. Interactions update the UI and still call the matching `on<Domain>Change` callback to report the new value.
- **No dual ownership:** when a controlled prop is provided, its `default*` counterpart is ignored. Switching a domain from uncontrolled to controlled (or back) mid-session is not supported; remount the Grid when changing mode.
- **Callbacks:** receive the resolved next immutable value (never an updater function). Updaters stay internal; arrays passed by the consumer are never mutated.
- **Invalid/rejected updates:** Gridly never throws or mutates consumer-owned props on rejection. A controlled `activeCell` that is not visible renders no active cell and is not auto-corrected; uncontrolled focus loss resets internal state to `null` and reports it. Selection resets on a data change are proposed through `onCellSelectionChange` so a controlled consumer decides whether to accept them.
- **Source data** is yours, through `data`. Edits are collected in a form draft and reach you through `onSubmit` (section 36).
- **Editing session** (open editor/error) stays Gridly-internal and is not a controllable domain in this initial contract.

There is no single `onStateChange`: every domain has its own callback, which receives the next value.

## 5. Custom cell rendering and editing

Implemented in GRID-022 (see section 25). Columns accept optional `cell` and `renderEditor`
renderers; Gridly calls them with typed row data, stable IDs, column metadata and explicit
commit/cancel/error callbacks. No internal React state, stores or table instances are exposed.

## 6. Styling contract

- Provide semantic class names.
- Provide CSS variables for theme tokens.
- Allow custom class names and style overrides where appropriate.
- Do not require Tailwind.
- Document whether the default stylesheet must be imported.

## 7. API stability

- Until 1.0, a minor version can change the API; versions follow semantic versioning and `CHANGELOG.md` lists each change.
- The packages are tested from a clean consumer project (section 38).
- React 18 and 19 are supported (section 37). Browser support is in the README; SSR is in section 38.

## 8. Core identity contract (GRID-004)

Framework-independent types live in `@niano/gridly-core` and are exported from its entry point.

- **Cell address** is `{ rowId: string; columnId: string }`. Cells are never identified by a persistent row index: sorting and filtering change visual positions but must not change identity. `isSameCell(a, b)` compares structurally.
- **Stable row ID** is supplied by `getRowId(row, index)` when provided; otherwise the documented default is `gridly-row-<ingestIndex>`, where `ingestIndex` is the row's position when data enters Gridly. The ID is captured once and does not follow sorting or filtering.
- **Validation behavior**: a row ID must be a non-empty string without leading or trailing whitespace (whitespace-only rejected). A violating `getRowId` throws `RowIdContractError` at ingest time, before rendering or mutation; the error names the offending index. Column IDs follow the same rules.
- **Columns** must expose a stable `id`; visual order, hiding and reordering never change it. `meta` is the extension point for framework features (for example `editable` flags layered by the React integration). `accessorKey` (optional) is the plain object key of the value; when absent the column ID names the field. `equals(a, b)` (optional) says when two values of the column are the same, for values such as arrays; the default is `Object.is`.
- **Rows** expose `{ id, data }` where `data` is consumer-owned; Gridly never mutates it.

## 9. Core data update contract (GRID-005)

Immutable update operations in `@niano/gridly-core` return a discriminated result `{ status: "updated"; rows } | { status: "rejected"; reason }` and never mutate consumer-owned input; rejected updates leave the input untouched (no partial writes).

- `updateCell(rows, { rowId, columnId }, value, columns?)` updates one cell by stable IDs. The target field resolves through the column's `accessorKey`, falling back to the column ID. Invalid addresses (`unknown-row`, `unknown-column`, `invalid-address` for malformed IDs) reject explicitly.
- `updateRowData(rows, rowId, data)` replaces one row's data immutably; `updateRowFields(rows, rowId, patch)` replaces only top-level fields listed in `patch`. Unknown row IDs reject with `unknown-row`.
- Nested structures are shared by reference; Gridly never mutates them in place.

## 10. Batch and transaction contract (GRID-006)

- `applyBatch(rows, edits, columns)` validates every edit first; any invalid edit rejects the whole batch (`{ status: "rejected"; errors: [{ index, reason }] }` in batch order) and nothing is written. Reasons: `invalid-address`, `unknown-row`, `unknown-column`.
- Valid batches apply all edits immutably and return `{ status: "applied"; rows; transaction }`. Duplicate cell addresses collapse last-wins inside the transaction (first previous, final next). An empty batch applies as a no-op with an empty change list.
- The returned `Transaction` is one history unit: `changes: CellChange[]` where each change carries `{ address, previous, next }`. `invertTransaction(transaction)` swaps previous/next, and inserted and deleted rows; `applyTransaction(rows, transaction, columns)` replays changes forward immutably and rejects atomically on any invalid change. One inverted transaction therefore reverses an entire multi-cell batch with a single undo.
- Determinism: batch results depend only on (rows, edits, columns); error order follows edit order; `Transaction.id` is caller-supplied and optional.
- **Rows:** `applyEdits(rows, { cells, insert, remove }, columns)` applies cell edits, new rows and deleted rows as one operation, all or nothing. `insert` is `{ rows, at? }`, where `at` is `{ before: rowId }` or `{ after: rowId }` and defaults to the end. It rejects with one `reason`: those of `applyBatch`, or `duplicate-row` when a new row has an ID that is taken. The transaction then also has `insertedRows` and `deletedRows`, lists of `RowPlacement` (`{ rowId, data, index, previousId, nextId }`). Undo puts a deleted row back next to the neighbours it had, and falls back to its old index when both are gone.
- **Plain rows:** for large tables, `applyDataEdits(rows, { cells, insert, remove }, columns)` and `applyDataTransaction(rows, transaction, columns)` do the same on the consumer's own array. `rows` is a `RowLookup`: `{ data, idAt(index), indexOf(id, hint?) }`. They return `{ status: "applied", data, transaction, touched, ids }`, where an edit of cells has the positions of the edited rows in `touched`, and added or deleted rows give the `ids` of the new array. Cell edits copy the array once and only the edited rows. `createRowDiff(columns)` is `diffRows` for one row at a time.

## 11. Undo/redo history contract (GRID-007)

`TransactionHistory` in `@niano/gridly-core` records committed transactions (which already carry per-cell previous and next values) and drives undo/redo:

- `commit(transaction)` records it as undoable and **clears the redo branch** — a new transaction after an undo discards the redo path.
- `undo(rows, columns)` applies the inverted transaction immutably; on success the undone transaction moves to the redo stack and the step returns `{ rows, transaction }`. Empty stack or a failed application returns `null` with stacks and input untouched.
- `redo(rows, columns)` reapplies the last undone transaction **forward**; on success it returns to the undo stack. Empty stack or failure returns `null`.
- `canUndo()` / `canRedo()` report availability; `undoDepth()` / `redoDepth()` expose stack depths.
- `new TransactionHistory({ limit })` keeps at most `limit` undo steps (default unlimited). `peek(direction)` reads and `discard(direction)` drops the next `"undo"` or `"redo"` entry.
- `replayHistory(history, direction, rows, columns)` is the step to use on consumer-owned data: it compares each entry with the current rows first. See section 27 for the rules.
- `replayData(history, direction, rows, columns)` is the same step on a `RowLookup`, with the result of `applyDataTransaction`. `move(direction)` moves the next entry to the other side for a caller that applies it itself.
- `renameRows(ids, rename)` gives rows new IDs in every entry, for example when a server replaced temporary ones. `ids` maps old to new, and `rename(data, rowId)` writes the ID into a row the history holds.
- One multi-cell transaction undoes as one action: a single `undo` reverses every cell of a batch paste.

## 12. TSV clipboard contract (GRID-008)

Framework-independent TSV in `@niano/gridly-core`; no browser clipboard APIs are used (core stays importable in server environments).

- `parseTsv(text): string[][]` — TAB separates fields, LF separates rows; CRLF and lone CR normalize to LF first. A single trailing LF does not produce an extra empty row; further empty lines yield rows with one empty field. Empty text yields zero rows; empty cells between tabs are preserved.
- Quoted fields: a field starting with `"` reads quoted; TAB/LF inside quotes are literal; `""` is one literal quote; after the closing quote remaining characters until the separator append literally. Mid-field quotes are literal.
- Deterministic malformed behavior: unterminated quotes consume the rest of the input as field content; ragged rows parse without error.
- `serializeTsv(rows): string` — fields containing TAB, LF, CR, `"`, or leading/trailing whitespace are double-quote wrapped with inner quotes doubled; other fields verbatim; TAB between fields, LF between rows, no trailing LF.
- Round-trip: `parseTsv(serializeTsv(x))` equals `x` for supported values. Limitations: trailing empty rows are not representable (trailing LF stripped on parse); no CSV comma semantics; CR inside quoted fields normalizes to LF (platform normalization runs before parsing), so CR-containing fields do not round-trip byte-identically.

## 13. Selection range contract (GRID-009)

`@niano/gridly` owns the cell selection; Gridly core adds only stateless range calculations and never owns selection state.

- `rangeBounds(anchor, focus, rowOrder, columnOrder)` resolves corner-pinned rectangles to index bounds in the current visual orders; corners in either order normalize to min/max; unknown corners yield `undefined`.
- `rangeAddresses(bounds, rowOrder, columnOrder)` enumerates cells row-major; `rangeContains(bounds, address, ...)` boundary-inclusive containment.
- All helpers key by stable row/column IDs: after sorting or filtering reorders rows, the same corner pair recomputes and identities inside the range remain valid (reorder-survival tests cover reversal).

## 14. Grid component initial props (GRID-010)

The public `Grid<TData extends RowData>` component from `@niano/gridly` (client boundary; `"use client"` directive preserved in the build) renders headers and the rows of its own row model, windowed by Gridly's own virtualization.

Initial props (editing, selection, sorting, clipboard and controlled-state props are documented by their own sections):

- `data: TData[]` — consumer-owned rows; never mutated.
- `columns: GridColumnDef<TData>[]` — typed adapter `{ id (required), accessorKey?, header?, cell?, renderEditor?, ... }`; `accessorKey` falls back to the column ID as the object-key accessor; `header` renders in `<th scope="col">`.
- `getRowId: (row, index) => string` — required (section 36); invalid IDs throw `RowIdContractError` at ingest.
- `className?: string` — root div class hook appended to the semantic `gridly-grid` root class; the scroll container is the root div itself (`overflow: auto`, height from the `height` prop, default 400px) and the table always renders `class="gridly-table"` with semantic `table/thead/tbody/tr/th/td` markup.
- `overscan?: number` — rows rendered above and below the visible window; default 5.
- `rowHeight?: number` — estimated row height in pixels before measurement; default 35.
- `columnVirtualization?: boolean` — whether the grid mounts only the columns in view. Default: automatic, on from 30 shown columns (hidden columns do not count) and off below, so a grid of fewer than 30 columns renders exactly as before. `true` forces it on and `false` forces it off, whatever the number of columns.
- `columnOverscan?: number` — columns mounted on each side of the visible ones when columns are virtualized; default 3.
- `height?: number | string` — height of the scroll container: a number is pixels, a string any CSS length (`"60vh"`, `"100%"`); default 400. The virtualizer measures the real container once it is laid out, so a CSS-string height scrolls and virtualizes like a pixel height; the first (server) render assumes 400px. A percentage needs a parent with a definite height.

Row virtualization (GRID-011): only visible rows plus overscan are in the DOM; the virtual range connects to the final displayed row model (sorted and filtered), so sorting/filtering re-maps stable row IDs to new visual positions without identity changes. Row keys are stable row IDs; `aria-hidden` spacer rows carry scroll offsets inside `tbody`. The first render (SSR and hydration) shows the same visible window, assuming the pixel `height` (400px for a CSS string).

Very tall tables: browsers stop working somewhere past 8 million pixels, about 250,000 rows of 35px (Firefox lets a sticky header scroll away past 8.9 million, and stops laying out past 17 million). Above 8,000,000px of rows the grid keeps the scroll height at that and places the rows itself, so every row stays reachable. Wheel, touch, keys and dragging a selection still move by real pixels; dragging the scrollbar jumps in proportion to the whole table. `scrollTop` of the scroll container is then not the distance in pixels to the first row. Below that height nothing differs.

Column virtualization: with it on, the grid windows the horizontal axis too. Per row, only the scrolling columns in view plus `columnOverscan` on each side are in the DOM. The rest are replaced by one `aria-hidden` `gridly-spacer` cell (and `<col>`) per run of skipped columns, as wide as the run, so mounted cells keep their position and `table-layout: fixed`, the `minWidth` and the scroll width are unchanged. The rules:

- **Pinned columns are always mounted**, left and right, and their sticky `left`/`right` offsets come from the layout, not from the DOM, so they stay right while the other columns scroll.
- **Data, not DOM.** Keyboard navigation, shift-extend, selection, copy, cut, paste, drag to fill, undo and CSV work on the displayed rows and visible columns, so they reach columns that are not mounted. Cells that are not mounted have no DOM focus: the column of the tab stop (the active cell, or the first cell), of an open editor, of the last selection corner, of an open column menu and of a column being resized or dragged is kept mounted, so moving the active cell mounts its cell in the same render, focuses it and scrolls it into view between the pinned columns.
- **Screen readers.** With virtualization on the table has `aria-colcount` set to the number of shown columns, and every mounted header and data cell has `aria-colindex` (1-based) and `data-column-index` (0-based). Neither is set with it off, because every column is then in the DOM. The count follows hiding and moving columns.
- **Widths.** Column widths come from the layout (`width`, `minWidth`, `maxWidth`, resizing), not from measuring the DOM, so resizing, moving, pinning and hiding columns work as they do without it.
- **Without layout.** If the grid has no width yet (jsdom without stubbed sizes), every column is mounted. The first render, on the server and in the browser, assumes a 1200 px wide grid, as rows assume a height.
- **Custom DOM code.** With virtualization on, a cell's position in its `<tr>` is no longer its column index; use `data-column-index`.

## 15. Active-cell focus contract (GRID-012)

Focus is owned by the Gridly React interaction layer, tracked by stable `{ rowId, columnId }` identity and separate from selection and editing (a focused cell is not necessarily selected; a selected cell is not necessarily focused).

- Pressing the mouse on a cell activates and focuses it, so a drag activates the cell it starts on. The active `<td>` has `class="gridly-cell-active"`, `tabindex="0"` and `aria-current="true"`. Every other cell has `tabindex="-1"`. A button or other control returned by a cell renderer keeps its own focus.
- **Tab stop:** among the cells there is exactly one tab stop (controls returned by a cell renderer keep their own): the active cell, or the first cell when no visible cell is active. Focus arriving on a cell makes it active and selects it (without an active cell, an existing selection is kept).
- **Vetoing moves:** a controlled consumer that rejects an `activeCell` change should control `cellSelection` too; otherwise the selection still moves, and after a mouse press DOM focus stays on the pressed cell.
- **DOM focus** follows the active cell after a user action in the grid, or when a cell already has focus. Changing `activeCell` from outside never takes focus from another element.
- **Scrolling:** when the active cell changes, the grid scrolls its own container (never the page) by the smallest amount that shows the cell below the sticky header. A mouse press does not scroll. The rows of the tab stop and of an open editor stay mounted outside the visible window.
- Movement (`up`/`down`/`left`/`right`) translates visible positions back to stable IDs and clamps at grid edges without wrapping; it returns null when the active cell is not visible.
- Sorting that reorders visible rows keeps focus pinned to its identity; removing or filtering the focused row, or hiding its column, loses focus (resets to null). Controlled/uncontrolled ownership is documented in section 26.

## 16. Cell and range selection contract (GRID-013)

The selection has one owner: `cellSelection`, as ranges of corners kept by row and column ID.

- Click (mouseDown) a cell selects it (`class="gridly-cell-selected"`); dragging across cells extends the range; Shift-click keeps the anchor fixed; Ctrl/Cmd adds a range, or takes a selected cell out, as in a spreadsheet.
- **Dragging past the visible cells (#62):** while the button is held near or beyond an edge, the grid scrolls in that direction, faster further out, and the range follows. The anchor may leave the DOM. Inside the grid only a move of at least 12 px towards the edge counts, so selecting sideways along the last visible row does not scroll. Releasing the button, the window losing focus, or a new `data`, `sorting` or `columnFilters` value stops it.
- Keyboard extend: Shift+Arrow, and Shift with the jump keys of section 17, extends the active range's focus corner keeping its anchor, guarded against IME composition and scoped to the grid root so inputs elsewhere are not hijacked.
- Selection and focus have separate owners. Mouse presses, arrow keys and Enter update both; a range selection, Shift+Arrow or a controlled value can still make them differ.
- **Semantics (GRID-024):** the `<table>` has `role="grid"`, `aria-multiselectable` and `aria-rowcount` (header plus displayed rows); rows have `role="row"` and `aria-rowindex`; cells have `role="gridcell"` and `aria-selected`. The grid's accessible name comes from the `aria-label` and `aria-labelledby` props of `Grid` (both strings), which are set on the `<table>`. `aria-labelledby` is an element ID and wins over `aria-label`, as in HTML. With neither, the table has no accessible name: Gridly adds no default text, because any default would be wrong for most apps and would read the same for every grid on a page.
- **Native text selection is off on data cells** (inline `user-select: none`), so a drag highlights cells and not their text. It works without the stylesheet. Editors and filter inputs keep normal text selection; a cell renderer can set `user-select: text` on its own content.
- Sorting/filtering/column reorder keep corners pinned by stable IDs and recompute what sits between; hiding a corner column makes the range inert until reshown. A new `data` array resets the selection, except after a drag to fill (section 28) and when rows arrive from a server (section 50). `Grid` has no prop to turn this off; a controlled `cellSelection` can reject the reset. Controlled/uncontrolled ownership is documented in section 26.


## 17. Keyboard navigation contract (GRID-014)

Grid-level keyboard behavior (scoped to the grid root; editor-internal keys belong to GRID-015):

- Arrow keys move the active cell by visible positions, clamped at first/last row and column without wrapping; with no active cell an Arrow (or Enter) activates the first cell.
- Arrow keys and Enter also move the selection: it becomes the new active cell, so copy, cut and Shift+Arrow act on it. `onCellSelectionChange` reports this.
- **Jumps:** Home and End go to the first and last column of the row. Ctrl/Cmd+Home and Ctrl/Cmd+End go to the first and last cell of the grid. Ctrl/Cmd+Arrow goes to the edge in that direction. It does not stop at empty cells on the way, as a spreadsheet does. Page Up and Page Down move by the rows in view, less one. With Shift, each of them moves the free corner of the selection instead.
- Ctrl/Cmd+A selects every displayed cell: the rows the filters leave and the shown columns.
- **Delete and Backspace** empty the selected cells, like a cut without the copy: one undo step, and locked cells are skipped. The value is the empty value of the cell type (section 42): `""`, `false` in a checkbox and `[]` in a multi-select. If every selected cell is locked, the grid says so and changes nothing. The cells stay selected, unless a cleared column is sorted or filtered, because its rows can then move.
- Shift+Space selects or deselects the row of the active cell when the grid has row checkboxes (section 45). Shift+F10 and the menu key open the row menu (section 41). Ctrl/Cmd+F opens the find bar (section 44). Ctrl/Cmd+Enter on a link or email cell opens its address, and on a file cell previews its first file (section 42).
- F2 opens the editor of the active cell when the cell is editable; on other cells it does nothing.
- Keys already handled by a control (`preventDefault()`), and keys from portals such as a menu opened from a cell, are ignored.
- Enter on a focused button or link (sort control, cell renderer content) is left to that control.
- Enter moves focus down one row and Shift+Enter up (spreadsheet-style; in an open editor see section 18); Escape clears focus and the cell selection; Tab/Shift+Tab move from cell to cell (see below).
- **Tab on a cell** goes one column right, Shift+Tab one column left, and on to the next or previous row at the end of one, as in a spreadsheet. The cell reached becomes active and selected. Past the last cell, or before the first, Tab leaves the grid. To leave from any other cell, press Escape, then Tab. A control that a cell renderer put in the cell is reached first. With pages, the last cell of the page is the last one.
- Shift+Arrow extends selection (GRID-013 contract) and takes precedence over focus movement.
- With nothing selected, Shift+Arrow starts the range at the active cell. The grid scrolls to show the extended edge (#62); the active cell stays where it is.
- Guards: all grid shortcuts skip when an IME composition is active (`nativeEvent.isComposing`; section 40) or when the event target is a text input (`INPUT`/`TEXTAREA`/`SELECT`/contenteditable), so editors are never hijacked.
- First/last row/column: movement stops at the edge; no wrap-around.

## 18. Active-cell editor lifecycle (GRID-015)

- Double-clicking an editable column cell mounts one editor inside that cell only (`td class="gridly-cell-editing"`); non-editable columns never open an editor. `GridColumnDef.editable` opts in (default false); `renderEditor` takes precedence over the built-in `editor` kind (custom editor contract in section 25); otherwise `editor` picks one of the ten built-in types (section 42), and a column without one uses the number editor for numeric values and text for the rest.
- **Locks per row:** `editable` can be a function of the row, `editable: (row) => row.status !== "closed"`. A cell it returns anything but `true` for is locked, everywhere: it opens no editor, and paste, cut, Delete, fill and replace skip it. One rule covers them all. The function runs for every edit and is not called on a column that sets `true`. A column with a function counts as editable, so the grid is a form (section 36) also when every row is locked. Locked cells have no look of their own; use `cell` to show the state.
- One editor exists at a time, mounted only in the cell being edited; no form state is created for any other cell.
- **Enter and Tab move on, as in a spreadsheet.** In a built-in editor, Enter saves and goes one row down, Shift+Enter up, Tab one column right and Shift+Tab left. The cell reached becomes active and selected, with no editor open. Tab goes on to the next row after the last column. Past the last row, or the last cell for Tab, the edit is saved and the cell stays; Tab does not leave the table from an editor, only from a cell. An invalid value keeps the editor open on Enter; Tab saves it with its mark and moves. In a long text, Shift+Enter is a new line. The neighbour is taken from before the save, so a row that the edit sorts or filters away does not take the focus with it. Escape, a pointer and custom editors (`renderEditor`) do not move. In a date or date-time field, Tab first goes through the field's own parts, as the browser does, and moves on from the last one.
- Enter saves the value into the form's draft (section 30), as a copy of the row with the field changed (`accessorKey`, else the column ID); the editor closes. Escape cancels and writes nothing; blur (Tab included) saves the typed value, valid or not (section 31).
- Editing is separate from focus and selection: the editing cell carries `gridly-cell-editing`, not `gridly-cell-active`/`gridly-cell-selected`; grid-level shortcuts skip text inputs so editor keys are never hijacked.
- Double-click, F2, typing a character on the active cell, or the key that starts an IME composition opens the editor and moves focus into it; touch also opens it (section 40). Enter and Escape that belong to an IME composition do not commit or cancel the editor (section 40).
- Double-click or F2 opens the editor and moves focus into it. After a commit or cancel, focus returns to the cell (or goes on to the next one, see above), unless the user had already moved focus elsewhere. If the edit filters its own row out, focus goes to the tab stop.

## 19. Editor parsing and validation contract (GRID-016)

- Column-level contract: `GridColumnDef.schema` overrides default editor validation. It is typed as `GridColumnSchema`, the structural `safeParse(value) => { success, error?: { issues: [{ message }] } }` shape that Zod 4 schemas satisfy, so any validator with that shape works and `@niano/gridly` never imports Zod. `validate(value, row) => string | null` plain override takes precedence; otherwise defaults are built in (text accepts strings; number accepts finite numbers; select accepts an option or empty; checkbox accepts booleans (section 39); the other types are in section 42; the messages match Zod 4's, e.g. `Invalid input: expected number, received string`; a number with no value, as after clearing its editor, says `labels.cells.invalidNumber`). Zod is needed only if you pass a Zod `schema` (install `zod` 3.25 or 4 yourself, section 37).
- Enter does not save an invalid value: the editor stays open with an accessible error (`role="alert"`, `aria-live="polite"`, input `aria-invalid`) inside the cell. Typing clears the error. Tab and blur save the value and mark it (section 31).
- **Rules across a row:** `validate` gets the row as second argument, with the new value already in it, so a rule can compare cells: `validate: (value, row) => (String(value) < row.start ? "Ends before it starts" : null)`. A validator that declares the second parameter also runs again for its own cell when another cell of the row changes, although nobody touched it. Gridly reads that from the function's `length`, so name the parameter without a default value.
- Number parsing: non-numeric input reports "Invalid number"; empty clears to `undefined` (rejected by `z.number()` unless a schema allows it).
- `@niano/gridly-core` imports no validator; validation is in `@niano/gridly`.

## 20. Clipboard copy and cut contract (GRID-017)

- Ctrl+C (or Cmd+C) copies the current cell selection as TSV through core `serializeTsv`; selection regions join with a blank line between disjoint rectangles; null values serialize as empty cells. Each cell type writes text that a paste reads back as the same value: a formatted number is written as a plain number (section 42).
- **With nothing selected,** as after an edit, a paste or an undo, copy, cut, Delete and Backspace act on the active cell, by key and from the right-click menu (section 53), and the fill handle is on it. Without an active cell they do nothing.
- Ctrl+X (Cmd+X) cut semantics: copy, then clear every selected editable cell to the empty value of its type (`""`, `false` in a `checkbox` column, `[]` in a `multiselect`) in one edit of the draft and one undo step; the selection resets after a successful cut. Clipboard failure aborts the cut (no data cleared) and shows an accessible error (`role="alert"` cleared after 3s).
- Clipboard permission failures fall back gracefully: `navigator.clipboard.writeText` when available, legacy `document.execCommand("copy")` otherwise; failures surface the error instead of throwing.
- Browser APIs are touched only inside handlers, never during module initialization; grid shortcuts skip text inputs and IME composition (GRID-014 guards).

- Cut never writes to read-only columns (`editable` is off by default) or cells a row locks (section 18): those cells are copied and kept. If every selected cell is read-only, the cut is rejected.
- Cut does not validate the clears. A cell the column rejects once cleared, such as a number cell, keeps the empty value and is reported as an error by the form (section 31).
- Copy and cut shortcuts also work with Caps Lock on (paste does not depend on the key). Ctrl+Shift combinations are left to the browser.

## 21. Multi-cell paste contract (GRID-018)

- Paste is handled through the browser `paste` event on the grid root (`event.clipboardData.getData("text/plain")`), not `navigator.clipboard.readText`, so it needs no HTTPS, secure context or permission, and behaves the same in Chromium, Firefox and WebKit. The Ctrl+V (Cmd+V) keydown is not prevented, so the browser fires the event. A `paste` aimed at a text input or inside `[data-gridly-editor]` (including the open built-in editor) is left to the browser, as is one that is already `defaultPrevented`. A paste with no text shows the clipboard error alert. The text is parsed TSV through core `parseTsv`, and maps the matrix onto target cells starting at the top-left cell of the selection (the most recent range when there are several), else at the active cell, else at the first cell.
- After a successful cut or paste the selection resets and the top-left cell of the range becomes active, so a following paste starts at the same cell.
- **Repeat:** with one range selected whose height and width are exact multiples of the copied block, the block repeats until it fills the range. So one copied value fills the whole selection. A range of any other size, or several ranges, get the block once, from the top-left cell.
- Cells in read-only columns and cells a row locks are skipped, and the other values keep their position; if every target is read-only, the paste is rejected with an error.
- Pasted rows beyond the last row and columns beyond the last column are dropped. With `pasteOverflow="addRows"` and a `createRow`, the grid adds rows for the ones past the end (section 41). It never adds columns and never wraps.
- Every pasted value is converted before the write (by the column's cell type, sections 39 and 42, inferred from the cell's value in the original data when `editor` is not set, as in the editor; blank text is not a number). Invalid values are written anyway and reported as errors by the form (section 31); no paste is rejected for its values.
- The whole paste is one edit of the draft and one undo step (section 27).

**Merged cells.** A spreadsheet copies a merged cell as its value in the first place and nothing in the others. When the HTML beside the text shows the merge, every cell it covers gets the value, and the grid says how many were filled. `pasteMerged="first"` keeps only the first. A paste from the right-click menu reads text alone, so it does not fill them.

**Header row.** When more than one row is pasted and every cell of the first one names the column it would go into, by `header` or `id` without regard to case, that row is left out and the grid says so.

**Result bar.** A paste that left errors, or lost rows, columns or read-only cells, shows a bar above the rows: how many cells were pasted, what has an error or was left out, "Next error", "Undo paste" while the paste is still the last edit, and a close button. A clean paste shows none. Its texts are `labels.pasteReport`.

## 22. Sorting and filtering contract (GRID-019)

- Sorting and filtering are Gridly's own row model (`packages/react/src/rowModel/`), over the rows of `data`. `manualSorting`, `manualFiltering` and `useGridServerData` leave them to a server (section 50).
- **Several columns:** a click on a header sorts by that column alone. Shift+click adds the column to the sort, and each further Shift+click takes its next direction, then takes it out. Every sorted header then shows its place (1, 2, ...). For touch and keyboard, the column menu has "Add to sort" once another column sorts. `sorting` lists the columns in order of importance.
- **Order:** dates sort by day, a multi-select by its labels, empty cells of those types first. Other columns sort by the raw value.
- The header control is a `<button>` that toggles column sorting; `aria-sort` on the `<th>` reflects ascending/descending and an `aria-hidden` indicator shows an up, down or two-way arrow icon; `GridColumnDef.filterable` columns have a filter in their column menu (section 43).
- When filters hide every row of non-empty `data`, the body shows a single "No matching rows" row. The text is `labels.grid.noMatchingRows` (section 48).
- Virtualization already connects to the final displayed row model, so sorted/filtered rows render through the same virtual range; stable row IDs survive reorder/filter (identity never follows visual position).
- Focus edge: when the active cell's row is filtered out the focus layer clears automatically (GRID-012 contract); selection corners stay pinned by stable IDs across sorts.

**Text and locale.** Text sorts by the `locale` of its column (section 42), `"en-US"` without one: "Ánh" stands beside "An", not after "Zung". Words compare one by one, and digits count as numbers when the first ten rows hold some, so "item 2" comes before "item 10".

**Large tables.** From 50,000 rows a sort runs in slices of a few milliseconds, so the page keeps scrolling and answering. The old order stays until the new one is ready, with `aria-busy` on the grid, `data-sorting` on its root and the label `view.sorting` for screen readers. The first render sorts at once, so that a server and the browser show the same rows.

**Busy state.** A sort or a paste that lasts more than 300 ms shows a box at the bottom of the view, with a line under the header.

| Work | The box says | Cancel |
|---|---|---|
| Sort of 50,000 rows or more | `view.sortingRows`, such as "Sorting 1,000,000 rows" | The order from before |
| Paste of 20,000 cells or more | `view.pastingCells` and a percentage | Escape too; no cell changes |

While such a paste runs, keys and presses that could change cells are dropped. Moving, scrolling and Ctrl/Cmd+C still work. The paste is still one change and one undo step. The last part, writing the rows, cannot be split, so a very large paste pauses the page there (about 1 s for 500,000 cells).

## 23. CSV import and export contract (GRID-020)

Basic CSV import/export, not full Excel compatibility: no formulas, no workbook semantics. Import converts text to typed values only through the column's `editor` and `parsers` (below). The dialect is framework-independent in `@niano/gridly-core` (`parseCsv` / `serializeCsv` exported standalone); the React helpers build on it. Cells are treated as data only — Gridly never interprets or executes cell content (CSV-injection cells such as `=cmd|...` export and import verbatim as text; consumers are responsible when opening exports in spreadsheet apps).

Dialect (`parseCsv` / `serializeCsv` in `@niano/gridly-core`, mirroring the TSV clipboard module):
- Fields separated by comma, rows by LF; CRLF and lone CR normalize to LF first (including CR inside quoted fields), so fields containing CR do not round-trip byte-identically; a leading UTF-8 BOM (U+FEFF) is stripped.
- Quoting (RFC 4180-style, minimal): a field starting with `"` is quoted; comma and LF inside quotes are literal; `""` is one literal quote; characters after the closing quote append literally until the separator; mid-field quotes are literal; an unterminated quote consumes the rest of the input deterministically.
- Empty text yields zero rows; a single trailing LF does not produce an extra empty row; further empty lines yield rows with one empty field; empty cells between commas are preserved.
- Rows may be ragged and parse without error at the dialect level; trailing empty rows are not representable (single trailing LF stripped on parse); a zero-field row serializes as an empty line and re-parses as one empty field.
- `serializeCsv` wraps fields containing comma, LF, CR, `"`, or leading/trailing whitespace in doubled quotes; rows join with LF, no trailing LF; `parseCsv(serializeCsv(x))` round-trips supported values (fields containing CR excepted, see normalization above).

React helpers exported from `@niano/gridly`:
- `exportCsv(rows, columns, options?)` exports exactly the rows passed, in order — pass the source `data` prop to export source data, or a displayed snapshot to export the currently displayed rows (explicit semantics: the argument is the row set). The header row (column `header` text falling back to the column id; empty-string headers also fall back) is included by default; `includeHeader: false` omits it. `columnVisibility` and `includeHiddenColumns` leave out hidden grid columns (section 29). Cells serialize null/undefined as empty, a `multiselect` as its values with commas, a number with a `format` with the decimal separator of its `locale`, other objects as JSON, everything else as `String(value)`; fields resolve through `accessorKey` falling back to the column id. A valid `Date` serializes as ISO 8601 (`toISOString()`, so it reads back with `csvParsers.isoDate`), an invalid `Date` as empty; booleans as `true`/`false` (read back with `csvParsers.boolean`). Limitations: `Map`/`Set` as `{}` (unsupported shapes), circular objects serialize as empty.
- `importCsv(text, columns, options?)` returns a preview instead of throwing: `{ ok, errors, rows, header, unmatched, missing }`. With `hasHeaderRow: true` the first row is excluded from data rows and says which column each file column belongs to (see "Matching columns" below); a header-only document imports zero rows; an empty document imports zero rows unless a header row is required (document-level error, `row: null`). Every data row must have as many fields as the header row (without one, or with `matchBy: "position"`: exactly `columns.length`); ragged rows are rejected all-or-nothing (`ok: false`, `rows: null`) with row-indexed errors carrying `expected N fields, found M`. Error `row` numbers are 1-based logical CSV rows (header row counted when present); quoted cells containing newlines mean the number is the logical row, not a byte line offset. Cells are keyed by the column field (`accessorKey` falling back to column id). Text is converted per column: `options.parsers[column.id]` (a `CsvParser`, `(text: string) => unknown`) when given; otherwise a column with an `editor` or a number `format` converts exactly like pasted text (sections 39 and 42; blank or non-numeric text in a `number` column is invalid); otherwise the cell stays a string. A parser reports invalid text by throwing an `Error`; its message is used. A cell that cannot be converted keeps its raw text in `rows` and adds `{ row, column, message }` to `errors` (`column` is the column id; structural errors have no `column`) instead of rejecting the import, mirroring paste, so a form can show the cell as invalid. Consequently `ok` is true when the document is well formed even if `errors` is not empty; check `errors.length` to require a clean import. Values a column `validate`/`schema` rejects after conversion are not import errors: the form reports them. `rows` is typed `Array<Record<string, unknown>>`. `csvParsers` ships `number` (finite, non-blank), `boolean` (`true`/`false`, case-insensitive) and `isoDate` (`YYYY-MM-DD` read as UTC, or a date-time with `Z`/offset; real calendar days only; returns `Date`); each throws on invalid text. Parsers also receive blank text, so for optional columns wrap them, e.g. `(t) => (t === "" ? null : csvParsers.isoDate(t))`. Columns without an `editor` stay text on import (paste infers a number from the existing value; import has none). Duplicate column fields collapse last-wins in the mapped records. Quoted commas and escaped quotes survive import.

**Matching columns.** With a header row, `matchBy: "header"` (the default) matches each header cell with a column: its `header` text first, then its `id`, ignoring surrounding spaces and case (the same case wins when two columns differ only in case). A `header` that is not a string matches by `id`. The order of the file does not matter.

- A file column that matches no column is left out and listed in `unmatched` (header texts).
- A column the file has no column for is listed in `missing` (column ids); the rows have no field for it.
- Two file columns for one column, or a header that several columns share, reject the file (`ok: false`, error at row 1).
- A file in which nothing matches is rejected.

`matchBy: "position"` takes the first file column as the first column, and so on; the header row then needs exactly `columns.length` fields. Without a header row, position is the only way.

`exportCsv` writes the header text of each column, or its id where the text would not lead back to it (two columns with one header). Where the id leads to another column too (it is another column's header text), it writes `header [id]`, which `importCsv` reads for such a column only, so a file it wrote imports into the same fields, also with columns reordered or hidden. Pass `exportCsv` the same column list as `importCsv`; use `columnVisibility` to leave columns out.

## 24. Styling and theme tokens contract (GRID-021)

Gridly never requires Tailwind, shadcn/ui, or any CSS framework. Grid markup exposes semantic class names; the default stylesheet in `@niano/gridly-themes/styles.css` is optional and opt-in. Apps on shadcn/ui can add `@niano/gridly-themes/shadcn.css` (below).

- **Opt-in default stylesheet**: `import "@niano/gridly-themes/styles.css";` once in the consumer app. Without it, the Grid still renders and scrolls (the scroll container keeps its inline height/overflow), but is otherwise unstyled. The stylesheet is isolated under `.gridly-grid` / Gridly class names and does not style bare global elements; it only declares `--gridly-*` default custom properties on `:where(:root)` and rules scoped to Gridly classes.
- **Sticky header:** the stylesheet makes `gridly-header` sticky and uses `border-collapse: separate`, because collapsed borders do not stay with a sticky header. Override `position` on `gridly-header` to opt out; scrolling adapts.
- **Customization hooks**: pass a consumer class through `Grid`'s `className` (appended after `gridly-grid`), or set `--gridly-*` variables on `:root`, any ancestor wrapper, or a consumer class on the Grid root. Token defaults are declared in `:where(:root)` with zero specificity, so consumer overrides win without `!important`. Semantic class rules can also be overridden in consumer CSS.
- **Row height**: virtualization starts from the `rowHeight` prop (default 35px) and then measures each rendered row, so spacing, font, or line-height tokens do not cause drift. A `rowHeight` close to the real height keeps the scrollbar steadier.
- **No runtime CSS-in-JS and no new dependency**: styling is plain CSS shipped through the existing `@niano/gridly-themes` package export.

### Semantic class names

| Class | Applied to |
| --- | --- |
| `gridly-grid` | Root scroll container (always present; consumer `className` is appended) |
| `gridly-table` | `<table>` |
| `gridly-header` | `<thead>` |
| `gridly-header-row` | Header `<tr>` |
| `gridly-header-cell` | Header `<th>`; `data-dragging` is set while the column is dragged |
| `gridly-header-sort` | Sort `<button>` wrapping the header text |
| `gridly-sort-indicator` | Sort direction mark; `data-sort` is `asc`, `desc` or `none` |
| `gridly-filter-input` | Filter and column search `<input>` in the column menu |
| `gridly-header-cell-pinned` | Header cell of a pinned column |
| `gridly-header-content` | Row with the controls inside a header cell |
| `gridly-header-label` | Header text |
| `gridly-header-required` | The `*` after the header text of a column that must be filled in; the `<th>` has `aria-required` |
| `gridly-header-state` | Icon that shows a filtered column |
| `gridly-header-pin` | Pin icon of a pinned column: a `<button>` that unpins it, or a `<span>` when the column has `pinnable: false` |
| `gridly-column-menu-button` | Button that opens the column menu |
| `gridly-column-menu` | Column menu panel |
| `gridly-column-menu-section` | One setting's row in the menu: pin, move or width |
| `gridly-column-menu-title` | Quiet text in the menu, such as the place of the column |
| `gridly-column-menu-controls` | Round buttons at the end of a setting row |
| `gridly-column-menu-value` | Place or width of the column, between two buttons |
| `gridly-column-menu-item` | Button in the column menu |
| `gridly-column-menu-field` | Filter or search input with its icon and clear button |
| `gridly-column-menu-group` | Rows that belong together, with a line between groups |
| `gridly-column-menu-header` | Name and place of the column, or back and "Show all" above the list of columns |
| `gridly-column-menu-columns` | Scrollable list of columns in the column menu |
| `gridly-column-menu-check` | One column's row in that list: a checkbox drawn as an eye |
| `gridly-header-group` | Header cell with the name of a group of columns |
| `gridly-header-group-blank` | Header cell above a column without a group |
| `gridly-header-group-label` | The text of a group name |
| `gridly-row-selected` | Row selected with its checkbox |
| `gridly-select-header` | Header cell of the checkbox column |
| `gridly-select-cell` | Checkbox cell of a row |
| `gridly-select-box` | The checkbox itself |
| `gridly-selection-bar` | Bar above a grid without a toolbar, with the actions for the selected rows |
| `gridly-selection-count` | Number of selected rows in that bar |
| `gridly-summary` | Totals row at the bottom |
| `gridly-summary-cell` | One cell of the totals row |
| `gridly-summary-content` | Name and value of a total |
| `gridly-summary-kind` | Name of a total, such as "Sum" |
| `gridly-summary-value` | Value of a total |
| `gridly-pagination` | Bar under the grid with the pages (section 51) |
| `gridly-pagination-size` | "Rows per page" and its choice |
| `gridly-pagination-select` | The `<select>` with the page sizes |
| `gridly-pagination-range` | The rows shown, such as "51–100 of 10,000" |
| `gridly-pagination-link` | Text button in the bar: select all rows, or go to an error |
| `gridly-pagination-errors` | Modifier of the button that goes to an error on another page |
| `gridly-pagination-pages` | The page buttons and the number of the page |
| `gridly-pagination-page` | "Page 2 of 200" |
| `gridly-pagination-button` | First, previous, next and last page |
| `gridly-skeleton-cell` | Placeholder cell while data loads |
| `gridly-skeleton` | The bar in a placeholder cell |
| `gridly-empty-state-content` | Wrapper of `emptyState` |
| `gridly-load-failure` | Message with "Try again" when rows from a server did not load |
| `gridly-row-menu` | The menu that a right-click on a cell opens (section 53) |
| `gridly-frame` | With a toolbar: the frame around toolbar, grid and pager (section 52) |
| `gridly-toolbar` | The toolbar; `data-level` is 0 to 3, how far it is shrunk |
| `gridly-toolbar-selecting` | Modifier of the toolbar while rows are ticked |
| `gridly-toolbar-button` | A button of the toolbar |
| `gridly-toolbar-icon` | The icon of such a button |
| `gridly-toolbar-separator` | Line between groups of buttons |
| `gridly-toolbar-custom` | Wrapper of a control of your own |
| `gridly-toolbar-status` | What the form has to say: the changes and the last save |
| `gridly-toolbar-danger` | Modifier of the Delete button of ticked rows |
| `gridly-toolbar-save` | Modifier of the Save button |
| `gridly-toolbar-badge` | Number of changes on the Save button in a narrow toolbar |
| `gridly-toolbar-note` | Line under a narrow toolbar with the last save or a restored draft |
| `gridly-menu` | The right-click menu and the three-dot menu of the toolbar |
| `gridly-menu-item` | An item of such a menu |
| `gridly-menu-icon`, `gridly-menu-label`, `gridly-menu-hint` | Its icon, its text and its shortcut |
| `gridly-menu-danger` | Modifier of "Delete row" |
| `gridly-menu-quick` | The top row of the right-click menu: cut, copy and paste |
| `gridly-menu-separator` | Line between groups of items |
| `gridly-column-filter` | The filter of a column in its menu |
| `gridly-column-filter-condition` | The condition of the filter, with its clear button |
| `gridly-column-filter-values` | The filter's value, or the two ends of "between" |
| `gridly-column-filter-choices` | The checklist of values of a filter |
| `gridly-sort-place` | Place of a header's column in a sort of several columns |
| `gridly-find-bar` | Find and replace bar at the top of the grid |
| `gridly-find-row` | One row of the find bar |
| `gridly-find-field` | A text field of the find bar |
| `gridly-find-status` | Match count or result in the find bar |
| `gridly-find-tools` | The buttons at the end of a find bar row |
| `gridly-find-button` | A button of the find bar |
| `gridly-cell-match` | Cell that matches the search |
| `gridly-resize-handle` | Drag handle on the edge of a header cell; `data-edge` is `left` or `right`, `data-resizing` is set during a drag |
| `gridly-header-icon` | Icon before the header text (`icon` on the column) |
| `gridly-pin-shadow` | Shadow strip where columns scroll under a pinned one; `data-edge` is `left` or `right` |
| `gridly-resize-guide` | Line over the rows while a column is resized |
| `gridly-drop-indicator` | Line over the rows where a dragged column would land; `data-edge` is `left` or `right` |
| `gridly-resize-size` | Current width shown while a column is resized |
| `gridly-cell-pinned` | Data cell of a pinned column |
| `gridly-row` | Visible data `<tr>` |
| `gridly-cell` | Every data `<td>` |
| `gridly-cell-active` | Active/focused cell modifier (GRID-012) |
| `gridly-cell-selected` | Selected cell modifier (GRID-013) |
| `gridly-cell-fill-target` | Cell that a fill in progress would overwrite (#57) |
| `gridly-cell-changed` | Cell whose value differs from the original data in a form (section 32) |
| `gridly-cell-invalid` | Changed cell whose value is invalid in a form (section 32) |
| `gridly-cell-error` | Error message of the active cell in a form (section 32) |
| `gridly-cell-pending` | Cell whose value `validateAsync` is checking (section 35) |
| `gridly-form-button` | "Try again" when rows from a server did not load; free to use in a bar of your own |
| `gridly-form-button-primary` | Modifier for the main button of a bar of your own |
| `gridly-error-list` | Root of `GridErrorList` (section 33) |
| `gridly-error-list-summary` | Number of errors in `GridErrorList` |
| `gridly-error-list-items` | List of errors in `GridErrorList` |
| `gridly-error-list-item` | Button that goes to the cell of one error |
| `gridly-error-list-more` | Number of errors past `limit` |
| `gridly-fill-handle` | Fill handle in the bottom-right cell of the selection (#57) |
| `gridly-cell-editing` | Editing cell `<td>` modifier (GRID-015) |
| `gridly-editor-form` | Active editor wrapper inside the editing cell (`<form>` for the default editor, wrapper `<div>` for a custom editor) |
| `gridly-editor-input` | Active editor `<input>`, or `<select>` for a select editor |
| `gridly-editor-select` | Active `<select>` of a `select` editor (also has `gridly-editor-input`) |
| `gridly-editor-checkbox` | Active `<input type="checkbox">` of a `checkbox` editor (also has `gridly-editor-input`) |
| `gridly-checkbox` | Built-in display of a boolean in a `checkbox` column; `data-checked="true"` when ticked |
| `gridly-editor-panel` | Part of an open editor that floats over the grid: a `longtext` field or a list of options |
| `gridly-editor-textarea` | The field of a `longtext` editor (also has `gridly-editor-input`) |
| `gridly-rating`, `gridly-rating-full`, `gridly-rating-rest`, `gridly-editor-rating`, `gridly-rating-input` | A rating, its filled and empty icons, and its editor |
| `gridly-person`, `gridly-avatar`, `gridly-person-hidden` | A person, the picture or initials, and the name that only a screen reader gets |
| `gridly-switch` | A `checkbox` with `display: "switch"` |
| `gridly-bar`, `gridly-bar-track`, `gridly-bar-fill` | A number with `display: "bar"` |
| `gridly-files`, `gridly-file`, `gridly-thumbnail` | The files of a `file` cell, one of them, and a picture shown for one |
| `gridly-file-editor`, `gridly-file-rows`, `gridly-file-status`, `gridly-file-actions`, `gridly-file-add` | The editor of a `file` cell, its list, the upload message, its buttons and "Add files" |
| `gridly-file-drop`, `gridly-file-icon`, `gridly-file-info`, `gridly-file-progress`, `gridly-file-done` | Its drop area, the picture or ending of a file, its name and size, the bar of an upload and "Done" |
| `gridly-preview`, `gridly-preview-bar`, `gridly-preview-name`, `gridly-preview-body`, `gridly-preview-steps` | The preview of a file: the dialog, its top bar, the file name, the file itself and the buttons between files |
| `gridly-tag`, `gridly-tag-comma` | The tag of an option with a `color`, and the comma between two of them |
| `gridly-option`, `gridly-option-label`, `gridly-option-empty` | An option of a searchable `select` or `multiselect` (`data-active` when highlighted), its label, and the text shown when none matches |
| `gridly-link-cell`, `gridly-link`, `gridly-link-open` | Content of a `link` or `email` cell, its address, and the button that opens it, shown in the active cell |
| `gridly-editor-error` | Validation error message inside the editing cell |
| `gridly-clipboard-error` | Alert for a failed copy, cut, paste, fill, undo or redo, at the bottom of the view |
| `gridly-clipboard-note` | Short note after a paste that went well, such as a header row left out |
| `gridly-paste-bar` | Bar above the rows after a paste that left errors or lost a part |
| `gridly-paste-bar-text` | What the paste did, in the bar |
| `gridly-paste-bar-button` | Next error, Undo paste and Close in the bar |
| `gridly-busy`, `gridly-busy-box` | What the grid is busy with, at the bottom of the view, and the box inside |
| `gridly-busy-percent`, `gridly-busy-cancel` | How far a paste is, and the Cancel button |
| `gridly-empty-row` | Row shown when filters match nothing |
| `gridly-empty-cell` | Its single cell, spanning all columns |
| `gridly-spacer` | `aria-hidden` virtualizer spacers: rows above and below the mounted rows, and header and body cells that stand in for columns that are not mounted |

### CSS variables (theme tokens)

Defaults live in `@niano/gridly-themes/styles.css` and can be overridden on `:root`, on any ancestor wrapper, on the Grid root via a consumer class passed to `className`, or through an override rule targeting `.gridly-grid`.

| Category | Token | Default |
| --- | --- | --- |
| Colors | `--gridly-color-bg` | `#ffffff` |
| Colors | `--gridly-color-text` | `#25292f` |
| Colors | `--gridly-color-muted` | `#5f646a` |
| Colors | `--gridly-color-border` | `#d9dfe6` |
| Colors | `--gridly-color-header-bg` | `#e6ecf3` |
| Colors | `--gridly-color-header-text` | `#12161b` |
| Colors | `--gridly-color-row-hover-bg` | `#edf3fb` |
| Colors | `--gridly-color-selection-bg` | `color-mix(in oklab, var(--gridly-color-active-ring) 20%, var(--gridly-color-bg))` |
| Colors | `--gridly-color-active-bg` | `color-mix(in oklab, var(--gridly-color-active-ring) 6%, var(--gridly-color-bg))` |
| Colors | `--gridly-color-active-ring` | `#2c57cd` |
| Colors | `--gridly-color-fill-target-bg` | `color-mix(in oklab, var(--gridly-color-active-ring) 11%, var(--gridly-color-bg))` |
| Colors | `--gridly-color-fill-target-border` | `var(--gridly-color-active-ring)` |
| Colors | `--gridly-color-fill-handle` | `var(--gridly-color-active-ring)` |
| Colors | `--gridly-color-control-bg` | `#ffffff` |
| Colors | `--gridly-color-control-border` | `#b2b8bf` |
| Colors | `--gridly-color-error` | `#b71824` |
| Colors | `--gridly-color-pin-shadow` | `rgb(31 42 56 / 18%)` |
| Colors | `--gridly-color-changed-marker` | `#c8800d` |
| Colors | `--gridly-color-match-bg` | a yellow tint of `--gridly-color-bg` |
| Colors | `--gridly-rating-fill` | `#b26a00` (a rating's `color` sets it) |
| Colors | `--gridly-tag-tint` | `#69707d` (each tag sets it to its option's `color`) |
| Colors | `--gridly-color-invalid-bg` | `color-mix(in oklab, var(--gridly-color-error) 8%, var(--gridly-color-bg))` |
| Spacing | `--gridly-spacing-cell-x` | `0.625rem` |
| Spacing | `--gridly-spacing-cell-y` | `0.375rem` |
| Spacing | `--gridly-spacing-header-gap` | `0.25rem` |
| Borders | `--gridly-border-width` | `1px` |
| Borders | `--gridly-border-style` | `solid` |
| Borders | `--gridly-border-radius` | `4px` |
| Typography | `--gridly-font-family` | `system-ui, -apple-system, "Segoe UI", sans-serif` |
| Typography | `--gridly-font-size` | `0.875rem` |
| Typography | `--gridly-line-height` | `1.4` |
| Focus | `--gridly-focus-ring-color` | `var(--gridly-color-active-ring)` |
| Focus | `--gridly-focus-ring-width` | `2px` |
| Focus | `--gridly-focus-ring-offset` | `-2px` |
| Focus | `--gridly-focus-ring-style` | `solid` |

The default palette (GRID-039) is one cool neutral (hue 255) for `text`, `muted`, `border`, `header-bg`, `header-text`, `row-hover-bg` and `control-border`, and one accent (hue 265) for `active-ring`, `fill-target-border`, `fill-handle` and `focus-ring-color`. The error and the changed marker are in the same lightness and chroma range. Body text keeps at least 4.5:1 on `bg`, `row-hover-bg`, `selection-bg`, `active-bg`, `fill-target-bg` and `header-bg`; `muted` keeps 4.5:1 on `bg`; `active-ring`, `focus-ring-color` and `error` keep 3:1 on the backgrounds they sit on. A test checks these ratios.

Derived defaults: `selection-bg`, `active-bg`, `fill-target-bg` and `invalid-bg` are `color-mix` tints, and `fill-target-border`, `fill-handle` and `focus-ring-color` follow `active-ring`. A custom property resolves its `var()` where it is declared, so overriding `--gridly-color-active-ring` on `:root` re-tints all of them, but an override on a wrapper or the Grid root must also set each derived token it wants to change (the playground themes do this). Vertical cell borders are the `border` color mixed 45% into `bg`; there is no separate token. Data cells use `font-variant-numeric: tabular-nums`, so digits line up.

**Dark palette.** The stylesheet declares the same color tokens a second time for dark mode (neutral hue 255 at low lightness, a lighter accent, and the same contrast ratios as above, which the test also checks). It applies in two ways:

- Automatically, when the system prefers dark (`@media (prefers-color-scheme: dark)`), unless the root element has `data-gridly-theme="light"` or class `light`.
- Forced, on the root or on any wrapper, with `data-gridly-theme="dark"` or class `dark`.
- Forced light, on the root or on any wrapper, with `data-gridly-theme="light"` or class `light`. On the root it also stops the system-dark rule; on a wrapper it restores the light palette inside a dark page.

The dark rules use `:where()`, so they have zero specificity and your overrides still win. The dark block also sets `color-scheme: dark`, so native controls and scrollbars follow. A theme you write has to cover dark mode itself (the playground themes declare a `.dark` variant).

**shadcn/ui theme.** `@niano/gridly-themes/shadcn.css` is a second optional stylesheet for apps that define the shadcn/ui tokens. Import it next to `styles.css`, in any order. It sets no layout and imports neither shadcn/ui nor Tailwind.

| Gridly tokens | shadcn/ui token |
| --- | --- |
| `bg` | `--background` |
| `text`, `header-text` | `--foreground` |
| `muted` | `--muted-foreground` |
| `header-bg`; `row-hover-bg` at 50% on `--background` | `--muted` |
| `border` | `--border` |
| `active-ring`, `fill-target-border`, `fill-handle`, `focus-ring-color`; the tints `selection-bg`, `active-bg`, `fill-target-bg` | `--primary` |
| `control-bg` | `--popover` |
| `control-border` | `--input` |
| `error`; the tint `invalid-bg` | `--destructive` |
| `--gridly-border-radius` | `--radius` minus 4px, at least 0 |

- Text on the primary color (the default Save button, the size shown while resizing, the tick) uses `--primary-foreground`. The font, spacing, changed marker and pin shadow stay Gridly's.
- **Values:** the tokens must be complete colors, as in shadcn/ui for Tailwind CSS v4. The v3 templates store bare HSL channels (`0 0% 100%`); there, set the `--gridly-*` tokens yourself with `hsl(var(--background))`.
- **Mode:** it follows the class `dark` on the root or a wrapper, not the system, and sets `color-scheme` on the root to match. A wrapper with `data-gridly-theme` or class `light` gets Gridly's own palette.
- **Overrides:** its selectors have the specificity of one type selector, so a rule on `:root` or a class wins in any order.
- **Contrast:** it is as good as the app's tokens. `e2e/shadcn-theme.spec.ts` checks the shadcn/ui neutral default in both modes. With a dark `--primary` in dark mode, set a lighter `--gridly-color-active-ring`.

Example override (playground demonstrates this pattern with a theme toggle):

```css
.my-grid {
  --gridly-color-header-bg: #e2e8f0;
  --gridly-color-header-text: #0f172a;
  --gridly-color-selection-bg: #fed7aa;
  --gridly-spacing-cell-x: 1rem;
}
```

```tsx
import "@niano/gridly-themes/styles.css";
import "./my-grid.css";

<Grid className="my-grid" data={rows} columns={columns} getRowId={(row) => row.id} />;
```

## 25. Custom cell renderer and editor contract (GRID-022)

Public types exported from `@niano/gridly`:

- `GridColumnDef<TData = unknown>` extends `GridColumnMeta` and adds:
  - `cell?: (context: GridCellContext<TData>) => ReactNode` — custom cell content; when absent the raw cell value renders as before.
  - `renderEditor?: (context: GridEditorContext<TData>) => ReactNode` — custom editor for editable cells; takes precedence over the built-in editor kind.
- `GridColumnMeta` — non-renderer metadata (`id`, `accessorKey`, `header`, `editable`, `filterable`, `sortable`, `pinnable`, `hideable`, `resizable`, `reorderable`, `icon`, `width`, `minWidth`, `maxWidth`, `group`, `summary`, `filterKind`, `editor`, `format`, `locale`, `dateOrder`, `searchable`, `options`, `schema`, `validate`, `required`). In `GridColumnDef<TData>` the functions `editable`, `validate` and `summary` get your row type; in `GridColumnMeta` the row is untyped and optional for `validate`, so typed and untyped columns fit together.

### Cell context

`GridCellContext<TData>` passes only plain data:

- `{ value: unknown; row: TData; rowId: string; columnId: string; column: GridColumnMeta; isActive: boolean; isSelected: boolean }`.
- The renderer is a render function called during render/SSR; define a component separately and return it if hooks are needed (e.g. `cell: ({ value }) => <StatusBadge value={value} />`).
- Returned nodes render inside Gridly's `<td class="gridly-cell ...">`, so selection/focus handlers, `gridly-cell-active`/`gridly-cell-selected` modifiers, and keyboard handling stay on the `<td>`. The renderer must not return `<td>`/`<tr>` elements.
- `row` is typed as `TData` when columns are typed `GridColumnDef<TData>[]`; `column` carries stable metadata so it remains compatible with untyped `GridColumnDef[]` annotations.
- Changing focus/selection re-renders the affected cells with updated `isActive`/`isSelected` flags.

### Editor context and lifecycle

`GridEditorContext<TData>` passes only plain data and callbacks:

- `{ value: unknown; row: TData; rowId: string; columnId: string; column: GridColumnMeta; error: string | null; commit: (value: unknown) => void; cancel: () => void }`.
- The editor mounts only after a double-click, F2, typing on the active cell or a second tap (section 40), in an editable cell of a column with `renderEditor`; only one editor exists at a time, inside `td.gridly-cell-editing` with a `[data-gridly-editor]` wrapper and `className="gridly-editor-form"`.
- `commit(value)` runs validation in this order: `column.required` for an empty value (section 55) → `column.validate` → `column.schema` (Zod) → built-in default (`column.editor` kind, inferring number/text from the original value). Custom editors pass the final typed value; the text parsing of the built-in editors does not run for them.
- A valid `commit` writes the value to the draft (field via `accessorKey`, else the column ID) and closes the editor.
- An invalid `commit` writes nothing; the editor stays open, `context.error` becomes the validation message, and Gridly renders an accessible `<span role="alert" aria-live="polite" className="gridly-editor-error">`. A later valid `commit` or `cancel` clears the error. Re-rendering the editor on error replaces the previous content, so editors should be controlled/stateless enough to preserve input or manage draft state in a component.
- `cancel()` closes the editor and writes nothing.
- The custom editor owns its internal keyboard/blur behavior (Enter/Escape/Tab, focus management) and must call `commit`/`cancel` itself. Grid-level shortcuts (arrows, Enter, Escape, clipboard) ignore any keydown originating inside `[data-gridly-editor]`, so inputs, comboboxes and buttons inside the editor (including portals triggered from it) are not hijacked.
- If a custom editor does not focus itself while mounting, Gridly focuses its first focusable control. Gridly tracks focus through portals, so a commit from a popup also returns focus to the cell.
- The editor renderer is a render function; return a component element if hooks are needed. No internal stores or Gridly state setters are exposed.

### Example (playground)

```tsx
type Row = { id: string; status: "active" | "paused" };

const columns: GridColumnDef<Row>[] = [
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    validate: (value) => (value === "active" || value === "paused" ? null : "Invalid status"),
    cell: ({ value }) => <Badge>{String(value)}</Badge>,
    renderEditor: ({ value, error, commit, cancel }) => (
      <StatusSelect
        value={String(value)}
        error={error}
        onCommit={commit}
        onCancel={cancel}
      />
    ),
  },
];
```

The `/playground` route uses shadcn `Badge` for the status cell and shadcn `Select` for the status editor; shadcn/Tailwind remain playground-only. Structural primitive overrides (swapping `<table>`/`<tr>`/`<td>` themselves, e.g. using shadcn `TableCell` as the `<td>`) are not part of this contract.

## 26. Controlled and uncontrolled state contract (GRID-023)

Gridly supports predictable single-owner control for ten state domains. Each domain follows the same rule: passing the controlled prop makes the consumer authoritative; omitting it lets Gridly own internal state seeded from the matching `default*` prop. When a controlled prop is provided, its `default*` prop is ignored.

| Domain | Controlled prop | Uncontrolled initial prop | Change callback | Uncontrolled default |
| --- | --- | --- | --- | --- |
| Active cell / focus | `activeCell?: CellAddress \| null` | `defaultActiveCell?: CellAddress \| null` | `onActiveCellChange?: (next: CellAddress \| null) => void` | `null` |
| Cell selection | `cellSelection?: GridCellSelectionState` | `defaultCellSelection?: GridCellSelectionState` | `onCellSelectionChange?: (next: GridCellSelectionState) => void` | `[]` |
| Sorting | `sorting?: GridSortingState` | `defaultSorting?: GridSortingState` | `onSortingChange?: (next: GridSortingState) => void` | `[]` |
| Column filtering | `columnFilters?: GridColumnFiltersState` | `defaultColumnFilters?: GridColumnFiltersState` | `onColumnFiltersChange?: (next: GridColumnFiltersState) => void` | `[]` |
| Column widths | `columnSizing?: GridColumnSizingState` | `defaultColumnSizing?: GridColumnSizingState` | `onColumnSizingChange?: (next: GridColumnSizingState) => void` | `{}` |
| Pinned columns | `columnPinning?: GridColumnPinningState` | `defaultColumnPinning?: GridColumnPinningState` | `onColumnPinningChange?: (next: GridColumnPinningState) => void` | `{ left: [], right: [] }` |
| Column order | `columnOrder?: GridColumnOrderState` | `defaultColumnOrder?: GridColumnOrderState` | `onColumnOrderChange?: (next: GridColumnOrderState) => void` | `[]` |
| Column visibility | `columnVisibility?: GridColumnVisibilityState` | `defaultColumnVisibility?: GridColumnVisibilityState` | `onColumnVisibilityChange?: (next: GridColumnVisibilityState) => void` | `{}` |
| Row selection (section 45) | `rowSelection?: GridRowSelectionState` | `defaultRowSelection?: GridRowSelectionState` | `onRowSelectionChange?: (next: GridRowSelectionState) => void` | `[]` |
| Page (section 51) | `pagination?: GridPaginationState` | `defaultPagination?: GridPaginationState` | `onPaginationChange?: (next: GridPaginationState) => void` | No pages |

Public state types exported from `@niano/gridly`:

- `CellAddress = { rowId: string; columnId: string }` (re-exported from `@niano/gridly-core`).
- `GridSort = { id: string; desc: boolean }`; `GridSortingState = GridSort[]`.
- `GridColumnFilter = { id: string; value: unknown }`; `GridColumnFiltersState = GridColumnFilter[]`. `value` is text or a `GridFilterCondition` (section 43).
- `GridRowSelectionState = string[]`, the IDs of the selected rows.
- `GridPaginationState = { pageIndex: number; pageSize: number }`; `pageIndex` 0 is the first page.
- `GridColumnSizingState = Record<string, number>`; `GridColumnPinningState = { left: string[]; right: string[] }`; `GridColumnOrderState = string[]`; `GridColumnVisibilityState = Record<string, boolean>` (`false` hides).
- `GridCellSelectionRange = { anchorRowId: string; anchorColumnId: string; focusRowId: string; focusColumnId: string; operation?: "include" | "exclude" }`; `GridCellSelectionState = GridCellSelectionRange[]`.

### Ownership and update behavior

- **Controlled mode:** Gridly reads the prop as the only writable truth, never writes an internal copy for that domain, and calls the matching callback with the complete proposed next value. If the consumer rejects the proposal (does not change the prop) or delays the update, the rendered UI remains on the controlled prop value.
- **Uncontrolled mode:** Gridly updates internal state immediately and also calls the matching callback to report the new value. `default*` values seed only the initial render and later prop changes to `default*` are ignored.
- **Callbacks:** always receive the resolved next immutable value, never an updater function. Gridly never mutates consumer-provided arrays, ranges, or rows.
- **Mode changes:** presence of the controlled prop determines ownership. Switching a domain from controlled to uncontrolled (or back) during the same mount is not supported; remount the Grid when switching modes.
- **Active cell edge:** uncontrolled focus that becomes invisible (row filtered/removed or column hidden) resets to `null` and reports `onActiveCellChange(null)`. A controlled `activeCell` that is not visible renders no active cell and is not auto-corrected or reported during render; consumer interaction can still propose a new value.
- **Selection reset edge:** clearing the selection for a new `data` array (section 16) is an `onCellSelectionChange` proposal; a controlled consumer may accept or reject it.
- **Source data:** there is no uncontrolled data mode. `data` is yours; the draft of edits belongs to the form (section 36). `useGridForm` takes `initialData` and holds both (section 30).
- **Editing session:** the open editor and validation error remain Gridly-internal (uncontrolled) and are not controllable.

### Controlled example (sorting and filtering)

```tsx
import { useState } from "react";
import {
  Grid,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@niano/gridly";

function ControlledGrid({ users, columns }: Props) {
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [columnFilters, setColumnFilters] = useState<GridColumnFiltersState>([]);

  return (
    <Grid
      data={users}
      columns={columns}
      getRowId={(row) => row.id}
      sorting={sorting}
      onSortingChange={(next) => {
        // Rejecting is simply not calling setSorting; the Grid stays on the old value.
        setSorting(next);
      }}
      columnFilters={columnFilters}
      onColumnFiltersChange={setColumnFilters}
    />
  );
}
```

### Uncontrolled example (defaults and reporting)

```tsx
<Grid
  data={users}
  columns={columns}
  getRowId={(row) => row.id}
  defaultSorting={[{ id: "name", desc: true }]}
  defaultColumnFilters={[{ id: "name", value: "Al" }]}
  defaultCellSelection={[
    { anchorRowId: "u1", anchorColumnId: "name", focusRowId: "u1", focusColumnId: "name" },
  ]}
  defaultActiveCell={{ rowId: "u1", columnId: "name" }}
  onActiveCellChange={(next) => console.log("focus", next)}
/>
```

## 27. Undo and redo in the Grid (#59)

- Ctrl/Cmd+Z undoes. Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y redo. The usual guards apply: text inputs, open editors and IME composition keep the browser's own undo.
- One editor commit, one cut, one clear, one paste, one fill, one "Replace all" and one row action are each one step. Sorting, filtering and selection are not recorded.
- Undo and redo write to the draft, like any other edit. A read-only grid records nothing, and the shortcuts do nothing. Values are not validated again.
- Discard (`form.reset()` without rows) is one step too: one undo brings every changed cell, added row and deleted row back, and redo discards again (section 30). The undo and redo shortcuts also work while the focus is on a button of the toolbar, where Discard leaves it.
- Rows that were added, duplicated or deleted come and go in the same history (section 41). The grid goes to the row that came back, or to the neighbour of the one that left.
- Cells are found by row and column ID in all of `data`, so a step also reaches rows hidden by a filter. Afterwards the selection resets and the top-left visible cell of the step becomes active.
- A new edit after an undo clears the redo path. The last 100 steps are kept.
- **Data changed by the consumer:** before each step, every cell it touches is compared (`Object.is`, or the content of the list for a `multiselect`) with the value the step expects.
  - If any cell holds another value, or its row or column is gone, nothing is written. The grid shows an error (`role="alert"`) and drops that step; older steps stay available.
  - Replacing `data` with equal values keeps history usable. Object values such as `Date` only match while they are the same object.
- History belongs to the form that the grid runs (section 30), so it survives a remount of `Grid` but not a remount of the component that calls `useGridForm`. `Grid` has no undo buttons of its own: use `form.undo()` and `form.redo()` (below).
- **`form.undo()` and `form.redo()`** step through the same history as the keyboard shortcuts, with the same checks, and return a `GridHistoryOutcome` the way `submit()` returns a `GridSubmitOutcome`: `{ status: "applied" }`, `{ status: "empty" }` (nothing to step), `{ status: "conflict" }` (the data changed; that step was dropped and the grid shows its error, as for the shortcut) or `{ status: "unmounted" }` (no grid shows the form). They are synchronous.
- **`form.canUndo` and `form.canRedo`** say whether the history holds a step, and the form renders again when that changes, so they can drive `disabled` on buttons. They do not compare the step with the data: `reset(nextData)` and new data keep the history, so a step that no longer fits is found out by `undo()`, which then returns `conflict` or `empty`.
- **Why the form owns the history (design choice):** the grid still does the work, because it knows the visible rows, focus and selection, and registers a step function with the form as it does for `goToCell`. The form holds the `TransactionHistory` so `canUndo` and `canRedo` exist before and after the grid mounts. `GridHistoryOutcome` is the one name added beyond `undo`, `redo`, `canUndo` and `canRedo`; a plain boolean could not tell an empty history from a conflict. Unlike the keyboard shortcut, a button click does not move focus into the grid.

## 28. Drag to fill (#57)

- **Handle:** one rectangular selection shows a small handle in its bottom-right cell. There is no handle without a form, with several ranges, while an editor is open, or when every selected column is read-only.
- **Drag:** the fill extends the selection up, down, left or right, along one axis at a time: the one the pointer moved furthest on, counted in cells. Cells that would change get `gridly-cell-fill-target`. Near or beyond an edge the grid scrolls, so a fill can cover any number of rows. Mouse, pen and touch work.
- **Values:** one selected cell is copied. Two or more cells that form a series count on: numbers with a constant step (10, 20 gives 30, 40), and `YYYY-MM-DD` dates a constant number of days or months apart (the 15th of January and of February give the 15th of March). A month without that day gets its last day. Any other cells repeat as a pattern. Both also work backwards when filling up or left. Each column of a fill down or up, and each row of a fill to the side, is looked at on its own.
- **Swap:** holding Ctrl or Cmd while releasing turns it around: one number or date counts up by 1 or a day, and two or more cells repeat.
- **Never a series:** text such as "Item 1", `datetime` values, and `select` and `checkbox` columns. Copied values keep their type.
- **Rows:** the fill follows the current visual order and leaves rows hidden by a filter alone. Source cells are never written.
- **Rules:** read-only and locked cells are skipped without shifting the pattern. Values are not converted; invalid ones are kept and reported as errors by the form (section 31).
- **Commit:** releasing the pointer writes to the draft once and makes one undo step. The source and filled cells become the selection; the active cell stays. If the fill changes a column that is sorted or filtered, rows can move, so the selection resets instead.
- **Cancel:** Escape, a cancelled pointer, the window losing focus, or a new `data`, `sorting` or `columnFilters` value ends the drag and changes nothing. Pass a stable `data` array, not one built on every render.
- **Accessibility:** the handle needs a pointer and is hidden from assistive technology. Keyboard users can copy and paste instead.

## 29. Column menu, widths, pinning and order

- **Menu:** the button at the right of a header opens a panel headed by the name and place of that column, with its settings: filter, sort, pin, move and width, then "Hide column" and "All columns". A setting is left out when the column does not allow it (`sortable`, `pinnable`, `reorderable`, `hideable` and `resizable` default to true, `filterable` to false); with none left there is no button. The sort directions read "Sort A to Z" for text, "Sort low to high" for numbers and "Sort ascending" for anything else, going by the first filled row. Sort and pin choices close the menu, and pressing the pressed one clears the sort or unpins the column. Opening the menu focuses its first button rather than the filter, so a phone does not open its keyboard. "Clear filter", the button beside the condition of a filter in use, keeps the menu open with focus in the filter. Escape, or Enter in a filter field, closes the menu, and focus returns to the button. A press outside closes it and leaves focus alone. The panel is never taller than the window; in a low window it scrolls.
- **All columns:** replaces the settings with a checkbox per column, drawn as an eye, "Show all" and a "Find a column" search. Focus moves to the back button, and going back puts it on "All columns". Escape goes back to the settings first; a second Escape closes the menu.
- **Header:** clicking the header text still sorts. An icon shows that a column is filtered, and a shadow marks the edge of the pinned columns. The menu button's accessible name says both. A pinned column also has a pin icon before its header text.
- **Filtering:** a condition and its value, by the kind of the column. See section 43.
- **Sorting by several columns:** while another column sorts, the menu has a row "Add to sort". Once the column is part of the sort, the row reads "Sort 2 of 2" and changes or removes only this column. The menu stays open. The two large sort buttons still sort by this column alone.
- **Widths:** columns have fixed widths and no longer follow their content. The width is `columnSizing[id]`, else `width`, else 160 px, kept between `minWidth` (default 60) and `maxWidth`. When the columns are narrower than the grid, the last column that is not pinned right takes the remaining space. Text that does not fit is cut off with an ellipsis (stylesheet).
- **Icon:** `icon` on a column puts a decorative icon before its header text. Screen readers skip it, and the accessible names and CSV headers stay the same.
- **Resizing:** drag the edge of a header. A guide line over the rows shows the new edge and the width in pixels. Double-click it to fit the column to its content (below); on a column whose width was changed, the first double-click goes back to the column's own width and the next one fits. Escape during the drag restores the width from before. `onColumnSizingChange` is called while dragging. The menu has a width input, buttons that change the width by 10 pixels and, for a changed width, "Reset width".
- **Fit to content:** "Fit to content" in the menu, or a double-click on the edge, makes the column as wide as its header, its values and its total, within `minWidth` and `maxWidth`. It looks at up to 10,000 rows, spread over the data, not only the rows in view. It cannot read the text inside a component that a `cell` renderer returns in rows that are not in the DOM. The result is a normal width in `columnSizing`.
- **Groups:** columns next to each other with the same `group` share a cell with that name above their headers. The row appears when a shown column has a `group`. Moving, pinning or hiding a column splits or joins the cells. A group has no menu and cannot be collapsed; it is only a label (`gridly-header-group`).
- **Pinning:** pinned columns stay visible on their side while the others scroll. `left` and `right` list IDs in display order; a newly pinned column goes next to the scrolling ones. Keyboard movement, selection, copy, paste and fill follow the displayed order. Clicking the pin icon in the header unpins the column, like pressing the pressed pin button in the menu, and focus moves to the column's menu button; with `pinnable: false` the icon is only a mark. Unpinning returns a column to its place in the column order. The stylesheet gives pinned cells the opaque background they need, and a shadow at the edge where other columns scroll under them (`--gridly-color-pin-shadow`).
- **Editing:** the editor covers its cell, so opening one does not change the width of the column or the height of the row. Validation messages float next to the cell. A custom editor gets the size of the cell; anything larger overflows it.
- **Order:** drag a header with a mouse or pen to move its column. A line shows where it lands, and the order changes on release. Escape, the window losing focus, or a change of `data` or of the columns ends the drag without a move. A press without a drag still sorts. Near an edge the grid scrolls sideways. Touch keeps scrolling the grid; "Move left" and "Move right" in the menu work for touch and keyboard, and the menu stays open between steps.
- **Order state:** `columnOrder` lists column IDs. Columns it does not list follow in the order of `columns`, and unknown IDs are ignored. `onColumnOrderChange` is called once per move with the whole order. Pinned columns only change places on their own side, which is reported through `onColumnPinningChange`; a move never pins or unpins. A column with `reorderable: false` cannot be moved itself, but other columns can be moved past it.
- **After a move:** keyboard movement, copy, paste and fill follow the new order. The active cell stays on its column. A selected range keeps its corner cells and covers the columns now between them. Undo does not cover the column order, and `exportCsv` follows the `columns` it is given.
- **Hiding:** the menu has "Hide column", and its "All columns" view has a checkbox per column and "Show all". That view is how a hidden column comes back, so it works without that column's header; it stays open between toggles, and "Show all" reports one `onColumnVisibilityChange`. Hiding the menu's own column closes it and moves focus to the next shown column's button. `hideable: false` (default true) keeps a column from being hidden from the menu. At least one column stays visible: the last shown column cannot be hidden from the menu, and when the state hides every column, the first one in `columns` is shown anyway (the state itself is not changed).
- **Visibility state:** `columnVisibility` / `defaultColumnVisibility` / `onColumnVisibilityChange` hold a `Record<columnId, boolean>` (`GridColumnVisibilityState`): `false` hides, a column that is missing or `true` is shown, unknown IDs are ignored. `onColumnVisibilityChange` receives the whole state. It does not change `columnOrder`, `columnPinning` or `columnSizing`: a hidden column keeps its place, side and width for when it returns.
- **Hidden columns and cells:** a hidden column is not rendered, so everything that works by displayed position skips it: arrow keys, Shift+arrow, Tab, paste (a pasted block continues in the next shown column), fill, copy and cut (shown columns of the range only; hidden cells are never cut). A selected range keeps its corners; when a corner column hides it moves to the nearest shown column inside the range, and a range left with no shown column is removed, reported through `onCellSelectionChange`. An active cell in a hidden column is dropped as for a filtered-out row (uncontrolled state is cleared; a controlled one is left to its owner). Undo and redo still change hidden cells; focus then goes to the first changed shown cell. Validation, `form.changes` and `form.errors` cover hidden columns too.
- **Going to a hidden cell:** `form.goToCell` (section 33) on a cell in a hidden column shows the column again through `onColumnVisibilityChange`, then goes to the cell. A controlled owner can keep the column hidden; nothing then moves. It returns false only when the cell is not in the data, or its row is hidden and there are no filters to clear.
- **CSV:** `exportCsv(rows, columns, { columnVisibility })` leaves out the columns the state hides; `includeHiddenColumns: true` keeps them. Without `columnVisibility` every column given is exported, as before.

## 30. Bulk-edit form: `useGridForm` (GRID-032)

`useGridForm` holds the draft of a bulk-edit table, so the consumer does not have to wire `data` and `onDataChange` by hand. `Grid` stays controlled and keeps no copy of the data: the hook owns `data` in place of the consumer.

```tsx
import { Grid, useGridForm } from "@niano/gridly";

function ProductsForm({ products }: { products: Product[] }) {
  const form = useGridForm({ initialData: products, columns, getRowId: (row) => row.id });
  return (
    <>
      <Grid {...form.gridProps} />
      <p>{form.changes.length} changed cells</p>
    </>
  );
}
```

- **Options:** `initialData`, `columns`, `getRowId`, `onSubmit` (section 34), the row options `createRow`, `pasteOverflow` and `setRowId` (section 41), `persistDraft` and `warnOnLeave` (section 49), `server` (section 50) and `labels` (section 48). `getRowId` is required: changes are matched to rows by these IDs. Pass a stable `columns` array and `getRowId` (defined outside the component or memoized), or changes are worked out again on every render.
- **`initialData`** is read on the first render only. Later values are ignored until `reset(nextData)`, so a refetch does not throw away the draft.
- **`gridProps`** holds `data`, `columns`, `getRowId` and `onDataChange`. Spread it on `Grid`; other `Grid` props can be added next to it.
- **`data`** is the draft: the original rows with every edit applied.
- **`changes`** lists `{ rowId, columnId, previous, next }` for every cell whose draft value differs from the original value (`Object.is`; a `multiselect` compares the content of its lists), in row order, then column order. It is worked out by comparing, so editing, pasting, filling and cutting all show up, and a cell that is undone or typed back to its original value is no longer a change. Sorting and filtering do not change it. Rows whose object did not change are skipped, so comparing 10,000 rows is cheap.
- **`addedRows` and `deletedRows`** list whole rows (section 41). Their cells are not in `changes`.
- **`isDirty`** is true with any changed cell, added row or deleted row.
- **`errors`** lists `{ rowId, columnId, message, source }` for cells whose value is invalid (section 31), cells `validateAsync` rejected (section 35) and cells `onSubmit` rejected (section 34).
- **`rowErrors`** lists `{ rowId, message }` for rows `onSubmit` refused as a whole (section 34).
- **`restoredDraft`** says what came back after a reload (section 49), and **`conflicts`** which edited cells also changed on the server, with **`rowConflicts`** for whole rows (section 50).
- **`gridProps.form`** connects the grid to the form (section 31). Its contents are not public API.
- **`undo()`, `redo()`, `canUndo` and `canRedo`** are described in section 27.
- **`reset()`** drops the draft. `reset(nextData)` also makes `nextData` the new original data. Section 34 says what they do while a submit runs, section 49 with a stored draft.
- **Undo after a discard:** a `reset()` that drops changes is one history step, so one `undo()` or Ctrl/Cmd+Z brings the whole draft back, rows in their places. It also stores the draft again with `persistDraft`. It records nothing without changes, while a submit runs, or while a stored draft still waits for its rows. With rows from a server the step is checked like any other (section 27): when a row it needs changed or is not loaded any more, the undo writes nothing and returns `conflict` or `empty`.
- **History and new rows:** `reset(nextData)` records no step. Neither call clears the history; a step that no longer fits the data is skipped as in section 27.
- **The ID field:** changing the value `getRowId` reads makes a row a different row. The form then reports one deleted and one added row, not a changed cell. Leave the ID column read-only.
- **Reloads:** the draft is lost on a page reload, unless `persistDraft` is on (section 49).
- **Core:** `diffRows(base, current, columns)` in `@niano/gridly-core` does the comparison and returns `CellChange` entries.

## 31. Invalid values in a form (GRID-033)

Invalid values from paste, fill and cut are written to the draft and reported in `form.errors`, so a pasted block can be fixed cell by cell.

- **Paste, fill, cut, clear, replace:** every editable target is written, valid or not, as one undo step. Read-only and locked cells are still skipped. Text that is not a number is kept as text, and the cell reports "Invalid number".
- **Errors:** `form.errors` lists `{ rowId, columnId, message, source: "validation" }` (also for `unique` and `validateRows`, section 54) for every changed cell whose value fails validation (`validate`, then `schema`, then the default of the editor kind). They are worked out from the current values, so they stay on the same cells through sorting and filtering, and follow undo and redo. Cells the user did not change are not checked, with two exceptions: a `validate` that reads the row (section 19), and cells of added rows that have a `validate` or `schema` (section 41).
- **Cell kind:** a column without `editor` takes its kind from the value in the original data, not the current one, so "abc" pasted into a number cell stays an error. Set `editor` on columns whose original values can be empty.
- **Built-in editor:** a number cell opens a text input with a decimal keyboard, so it shows invalid text as it is. Enter on an invalid value still shows the message and keeps the editor open. Leaving the editor saves the typed value, valid or not, so pressing a submit button never loses it; outside a form, leaving still cancels. Escape cancels in both.
- **Custom editors** validate in `commit` as before (section 25). A custom editor that is still open has not saved its value.
- **The draft can hold values that do not match `TData`,** such as text in a number field, while the user fixes them. Read `form.errors` before using `form.data`.

## 32. Changed and invalid cells (GRID-034)

In a grid that gets `gridProps` from `useGridForm`:

- **Changed cells** get `gridly-cell-changed`. The stylesheet draws a mark in the top-right corner (`--gridly-color-changed-marker`), which stays visible when the cell is active, selected or pinned.
- **Invalid cells** get `gridly-cell-invalid` and `aria-invalid="true"`. The stylesheet gives them a wavy line along the bottom of the cell in `--gridly-color-error`, drawn as a background so custom cell content cannot clip it, and the background `--gridly-color-invalid-bg`, so they are told apart by more than color. A selected range keeps its own background, and the underline still shows.
- **Message:** the active invalid cell shows its message in a `gridly-cell-error` element next to the cell, without changing the row height, and refers to it with `aria-describedby`, so a screen reader reads the message with the cell.
- The markers follow row and column IDs, so they stay on the right cells through sorting, filtering, pinning and virtualized scrolling.

## 33. Error list and going to a cell (GRID-035)

```tsx
<Grid {...form.gridProps} />
<GridErrorList form={form} />
```

- **`GridErrorList`** shows the number of errors in a `role="status"` line and a button per error, "Row 4, Qty: Invalid number". Row numbers count from 1 in `form.data` order; column names come from `header` text, else the column ID. Errors are in data order, then column order, and include rows hidden by a filter. Rows `onSubmit` refused as a whole come first: "Row 4: ...". Props: `form`, `limit` (default 100: later errors are counted but not listed, so a large paste stays fast), `className` and `labels` (section 48; inside `Grid` it follows the grid's).
- **Going to an error:** the button calls `form.goToCell({ rowId, columnId })`. The grid selects the cell, makes it active, focuses it and scrolls it into view, also when its row was outside the rendered rows.
- **Hidden rows:** when the column filters hide the row, the grid clears them first, through `onColumnFiltersChange` like any other filter change, and then goes to the cell. A controlled owner can keep its filters; nothing then moves and focus stays where it was. The cleared filters are not restored afterwards.
- **Hidden columns:** a cell in a hidden column shows the column again first (section 29).
- **`form.goToCell`** returns false when no grid shows the form, the cell is not in the data, or its row is hidden and there are no column filters to clear. It can also be called from your own error UI.

## 34. Submitting a form (GRID-036)

```tsx
const form = useGridForm({
  initialData,
  columns,
  getRowId: (row) => row.id,
  onSubmit: async ({ changedRows }) => {
    const response = await save(changedRows);
    if (!response.ok) return { errors: response.cellErrors };
  },
});

<button onClick={() => form.submit()} disabled={form.isSubmitting}>Save</button>
```

- **`form.submit()`** returns a promise of how it ended: `submitted`, `unchanged` (no changes, or no `onSubmit`), `busy` (another submit is running), `blocked` (cells have errors; they are included), `rejected` (`onSubmit` returned errors and nothing is saved), `partial` (some rows are saved, see below) or `failed` (`onSubmit` threw; the error is included). It never throws.
- **Errors block the submit,** including errors in rows a filter hides. `onSubmit` never receives a value that fails validation.
- **`onSubmit`** receives `{ data, changes, changedRows, addedRows, deletedRows }`: the whole draft, the changed cells, the original rows with at least one change, the new rows and the deleted rows (section 41). A row is in only one of the last three lists. It is called once per submit; `isSubmitting` is true while it runs, and a second `submit` meanwhile does nothing.
- **Success:** the submitted data becomes the original data, so `isDirty` turns false. Cells edited while `onSubmit` ran stay changes.
- **IDs from the server:** return `{ ids: { temporaryId: realId } }` for added rows (section 41).
- **Server errors:** return or resolve `{ errors: [{ rowId, columnId, message }] }` to reject cells. They are added to `form.errors` with `source: "server"`, show in the grid and the error list like validation errors, and go away once the cell's value changes. Without `saved`, any error leaves the whole draft unsaved. They block the next submit until the value changes; `reset` clears them.
- **Row errors:** leave out `columnId` to refuse a whole row, for example one that cannot be deleted. It is in `form.rowErrors` (`GridRowError`: `{ rowId, message }`) and at the top of the error list, until the row is edited, its deletion is undone or the next answer comes. It does not block the next submit.
- **Partial save:** return `{ errors, saved: "others" }` when your server saved every row without an error, or `saved: [rowId, ...]` to list the saved rows by their submitted IDs. Those rows become original data; the others stay changes with their errors, and the next submit sends only them. A row is saved whole or not at all: a row with an error never counts as saved, even when it is listed. Use the submitted row IDs in `errors`: when one names a row that was not submitted, `"others"` counts no row as saved, and the console says so. Added and deleted rows follow the same rule, and `ids` applies to the saved rows.
- **The `partial` outcome** has `savedRowIds` (with their real IDs, also of deleted rows), `unsavedRowIds`, `errors` and `rowErrors`. When every row is saved the outcome is `submitted`; when none is, `rejected`, with `rowErrors` only when whole rows were refused.
- **`reset()` while a submit runs** drops the draft, but what was sent can still be saved. The rows your server then saves are the original data, the refused ones go back to the original, and edits made after the reset stay changes. The Discard button of the default bar is disabled meanwhile; do the same in your own bar.
- **`reset(nextData)` while a submit runs** keeps those rows as the original data; they are newer than what was sent.
- **Undo after a save** still works. Undoing a saved deletion brings the row back as an added row, because the server no longer has it.
- **Failure:** when `onSubmit` throws or rejects, the draft and its changes stay, and `submit` can be called again.
- Gridly sends no requests itself, and stores nothing unless `persistDraft` is on (section 49).

## 35. Async validation (GRID-037)

```tsx
const columns: GridColumnDef<Product>[] = [
  {
    id: "sku",
    editable: true,
    validateAsync: async (cells, { signal }) => {
      const taken = await checkSkus(cells.map((cell) => cell.value), { signal });
      return cells.map((cell, index) => (taken[index] ? "SKU already exists" : null));
    },
  },
];
```

- **`validateAsync(cells, { signal })`** on a column runs in a `useGridForm` form only. It receives every changed cell of the column that passes the other validation, as `{ rowId, row, value }`, in one call, so pasting 5,000 cells makes one request per column. It returns a promise of one message, or `null` for a valid value, per cell, in the same order.
- **When it runs:** after a change, for cells whose current value has no result yet. A result belongs to the value it was made for; a cell that changes again gets a new check, the running call is aborted through `signal`, and a late result for an old value is never used.
- **Pending:** `form.pendingCells` lists the cells being checked and `form.isValidating` says whether any are. Those cells get `gridly-cell-pending` and `aria-busy="true"`.
- **Errors** join `form.errors` with `source: "async"` and show like other errors.
- **Failures:** a call that throws or rejects, or returns something other than one string or `null` per cell, gives each of its cells the error "Couldn't check this value". The value is never treated as valid. The next `submit` checks those cells again.
- **Submit** waits for running checks, and is blocked by their errors. `isSubmitting` is true while it waits.
- Unmounting the form aborts running checks. Results are not shared between cells with the same value.

## 36. Grid as a form (GRID-040)

`Grid` chooses its mode from its columns:

| Columns | Mode |
| --- | --- |
| At least one has `editable: true` or a function | **Form.** Edits, pastes, fills, cuts and undo change a draft. Invalid values stay in their cells as errors (section 31). `onSubmit` receives every change when the user saves. |
| None | **Read-only table.** No editor, no fill handle, no clipboard writes, no history. Sorting, filtering, pinning, resizing, ordering, selection and copy still work, and no callback is needed. |
| `form` and `onDataChange` from `useGridForm(...).gridProps` | **Your own form.** `Grid` follows the hook; use it for a custom toolbar (sections 30 to 35). |

- **`onSubmit(submission)`:** the contract of `useGridForm`'s `onSubmit` (section 34): `submission.changes`, `changedRows`, `addedRows`, `deletedRows` and `data`; return or resolve `{ errors }` to reject cells or rows, with `saved` when the others were saved anyway, or `{ ids }` for added rows; throw to report a failure. Without it, Save does nothing (the outcome is `unchanged`) and the draft stays.
- **`getRowId`** is required, because selection, undo and a form's changes follow rows by ID.
- **`data`:** read as the original rows. Keep it in state and do not build it on every render. After a successful save the submitted rows become the original; passing the saved rows as `data` is the same state.
- **A new `data` array** (another reference) gives new original rows. The unsaved changes and their errors move onto them in these cases:
  - a submit is running; the new rows then appear when it ends;
  - the changes were in a submit, or were made since, and something is still unsaved: refused, failed or edited meanwhile;
  - `persistDraft` is on (section 49);
  - the bar still reports changes that could not be kept.

  In every other case the form starts again from the new rows and the unsaved changes are dropped. A change moves along only while its original value is still the same. Otherwise the new value shows, and the change is listed in `form.restoredDraft.dropped` and counted in the bar.
- **`actions`** (default `true`): shows the toolbar (section 52) above the grid and a `GridErrorList` below it. `actions={false}` hides both. `toolbar={false}` hides only the toolbar.
- **`renderActions(form)`:** replaces the toolbar and the error list with your own; it receives the `GridForm` that `Grid` runs (section 30). Pass `toolbar` as well to have both.
- **Switching mode:** adding or removing the last editable column swaps the mode and remounts the grid, which resets its selection and history. Choose the columns once.
- **`onDataChange`** is no longer a prop to set yourself. Edits that used to arrive through it arrive through `onSubmit`.

## 37. Packages, module formats and CSS (GRID-028)

This is what an install from npm contains. Each package sets `publishConfig.access` to `public`, so a scoped publish never defaults to restricted.

| Package | Entry points | Ships |
|---|---|---|
| `@niano/gridly` | `.` | `dist/` (JavaScript, and `.d.ts` for the public API), `README.md` |
| `@niano/gridly-core` | `.` | `dist/`, `README.md` |
| `@niano/gridly-themes` | `./styles.css`, `./shadcn.css` | `src/styles.css`, `src/shadcn.css`, `README.md` |

- **Module format: ESM only.** `exports` has an `import` condition and no `require`, so a CommonJS `require("@niano/gridly")` fails; use `import`, or a bundler. Declarations are `.d.ts` files next to the JavaScript, for what the entry point reaches, listed under the `types` condition (first, so TypeScript finds it). They resolve under `moduleResolution` `Bundler` (the playground) and `NodeNext` (`tests/package-contract.test.ts`); `Node16` and the legacy `node10` are not tested.
- **No source maps.** The sources are not published. The JavaScript is not minified; its comments are removed, and the doc comments of the public types stay in the declarations. `tests/size-budget.test.ts` limits the sizes.
- **Only the entry points are importable.** `exports` blocks deep imports such as `@niano/gridly/dist/...`. `@niano/gridly`'s runtime API is `Grid`, `GridErrorList`, `useGridForm`, `useGridServerData`, `exportCsv`, `importCsv`, `csvParsers` and `defaultLabels`, plus types; a test keeps it that way. `@niano/gridly-core` is the engine `@niano/gridly` builds on; use it directly only for headless data, selection and history logic.
- **CSS entry point:** `import "@niano/gridly-themes/styles.css"` once in the app, as in section 2. It is a plain stylesheet, so any bundler that handles CSS imports works. It is the only side effect: `@niano/gridly` and `@niano/gridly-core` are marked `"sideEffects": false` and tree-shake, and `@niano/gridly-themes` marks only `**/*.css`.
- **React is a peer.** `@niano/gridly` needs `react` and `react-dom` `^18.0.0 || ^19.0.0` from the app (CI runs the package tests and a type check on both) and bundles neither (the build only compiles TypeScript, so no copy of React can end up in `dist/`). `react-dom` is a peer because the grid imports `flushSync` from it. Everything else the package imports (only `@niano/gridly-core`) is a regular dependency, and a test checks that every package imported from `dist/` is declared.
- **Zod is an optional peer** (`zod` `^3.25.0 || ^4`, `peerDependenciesMeta.zod.optional`). `@niano/gridly` has no runtime or type import of Zod: `GridColumnDef.schema` takes anything with the `safeParse` shape (`GridColumnSchema`). An app that only uses `validate` functions or the editor defaults installs no Zod; an app that passes a Zod schema installs `zod` itself, so there is one Zod copy and no version mismatch. (Breaking install change: before this, `zod` came with the package.) The range includes Zod 3.25+ because only `safeParse` is called; a Zod 3.25.76 schema was checked to type-check against `GridColumnSchema` (strict, `exactOptionalPropertyTypes`) and to return the expected `issues[0].message`. Default messages for built-in checks follow Zod 4's wording. Tests check the peer metadata and that `dist` never imports `zod`.

## 38. Installing outside the monorepo, SSR and import constraints (GRID-029)

`pnpm consumer` (`scripts/consumer-fixture.mjs`, the `consumer` job in CI) packs the three packages with `pnpm pack`, installs the tarballs with npm into a new project in the OS temp folder and uses them from there. The project has no workspace, no path aliases and no hoisted `node_modules` from the repo. To test the `@niano/gridly-core` of this checkout and not the one on npm, the project points `@niano/gridly`'s dependency on it at its tarball through npm `overrides`. The run checks:

- **Install:** the packages are installed, not linked, and `@niano/gridly` resolves the app's own `react`; there is one copy of React.
- **Types:** a `.tsx` file using `Grid`, `useGridForm`, `GridErrorList`, a Zod `schema`, `exportCsv` and `parseCsv` compiles (a second project without Zod and with `validate` functions compiles, renders on the server and hydrates too) under `strict`, `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`, with `moduleResolution` `NodeNext` and with `Bundler`, and with `skipLibCheck: false`, so every shipped declaration compiles. Two `@ts-expect-error` lines check that the types are real and not `any`.
- **Server:** in plain Node, with no DOM, `@niano/gridly-core` imports and runs, and `renderToString` renders a `Grid` (headers and rows) and a `useGridForm` grid. The stylesheet resolves through `exports`.
- **Hydration:** the server markup hydrates in jsdom with the same props without a hydration error, and the rows are still there afterwards.

Constraints for apps:

- **SSR works; interaction is client-only.** `@niano/gridly` and `@niano/gridly-core` touch no browser API when imported or rendered on the server. The first render, on the server and when hydrating, shows the row window the virtualizer assumes before it can measure (section 14). Editing, selection, keyboard, clipboard and fill start after hydration. Render the server and the client with the same `data` and `columns`, or React reports a hydration mismatch.
- **React Server Components:** the modules with hooks or event handlers (`Grid`, `useGridForm`, `GridErrorList` and their internals) start with `"use client"`. Columns hold functions (`getRowId`, `cell`, `validate`, a Zod `schema`), which cannot be passed from a Server Component, so define the grid in a client component (`"use client"`, as in the README) and pass it serializable `data`. `exportCsv`, `importCsv` and `@niano/gridly-core` have no such directive and work in Server Components and route handlers.
- **CSS is a bundler import.** Node cannot import `.css`; `import "@niano/gridly-themes/styles.css"` belongs in code a bundler processes. `import.meta.resolve("@niano/gridly-themes/styles.css")` gives its path.
- **Not tested:** CommonJS (`require` fails, section 37), `Node16` and `node10` resolution, Bun, Deno and edge runtimes, and npm or Yarn workspaces as installers of the packages themselves.

## 39. Select and checkbox editors

These are two of the ten kinds of `GridColumnMeta.editor` (type `GridEditorKind`); section 42 has the others. All need `editable`, and `renderEditor` takes precedence.

This section describes the plain `select`, the browser's own drop-down. `searchable: true` turns it into a list with a search field, section 42.

**Select.** `editor: "select"` with `options: readonly GridSelectOption[]`. An option is a string, a number, or `{ value: string | number; label?: string }`; the cell holds the value, never the label. Without a `cell` renderer the cell shows the label of the option, or the raw value when no option has it.

- Editor: a native `<select class="gridly-editor-input gridly-editor-select" aria-label="Cell editor">` with one option per entry, after a first option for no choice when the column accepts one (see "Empty choice" below). Enter saves the chosen value; Escape cancels; choosing with the pointer saves at once; leaving the select (Tab, click elsewhere) saves a changed value and cancels an unchanged one.. An invalid value (for example from a `validate` rule) keeps the editor open with the usual alert.
- Empty choice: the list starts with `No selection` (value `""`) when the column accepts `""`, which the default validation does. The editor asks the column's `validate`, `schema` or default once, when it opens. A column that rejects `""` has no such entry; if its cell is empty, the closed select shows a `Select…` placeholder that cannot be chosen. An option of your own with the value `""`, such as `{ value: "", label: "Unassigned" }`, replaces the built-in entry, at its place in `options` and with its label, which the cell then also shows for `""`.
- Default validation: the value is one of the options (strict equality, so `3` is not `"3"`), or empty (`""`, `null`, `undefined`: no choice). The message is `Invalid option: expected one of a|b|c`. Use `validate` or `schema` to make a choice required; they take precedence as everywhere (section 19).
- Copy writes the value, not the label. Paste and CSV import read text as a value, else a label, else either ignoring case and surrounding blanks (`prepareCellValue` with the paste parse); empty text is no choice. Text no option has is written anyway and reported by the form as an invalid cell, like any rejected paste. Cut and Delete write `""`. Fill copies values unchanged.

**Checkbox.** `editor: "checkbox"`; the value is a boolean. Without a `cell` renderer a boolean shows as `<span class="gridly-checkbox" role="img" aria-label="Checked|Unchecked" data-checked>`; any other value shows as it is.

- Editor: `<input type="checkbox" class="gridly-editor-input gridly-editor-checkbox" aria-label="Cell editor">` showing the current state. Space toggles it; Enter saves; Escape cancels; leaving it saves a changed box. F2 or double-click opens it, as for every editor.
- **Space on the active cell** of an editable checkbox column toggles it directly through the same write, without opening the editor: one undo step. It acts on the active cell only and skips cells with a custom `renderEditor`, read-only columns, focused buttons and links, and anything inside `[data-gridly-editor]` or a text input, like the other grid shortcuts. Only checkbox columns toggle: on a select or read-only cell Space does nothing (and does not scroll the page), and on a text or number cell it is an ordinary character that starts typing, see "Typing on a cell" below.
- Default validation: a boolean. The message is `Invalid input: expected boolean, received <type>`.
- Copy writes `true` or `false`. Paste and CSV import read `true`, `yes`, `y`, `1`, `checked` as true and `false`, `no`, `n`, `0`, `unchecked` or empty text as false, ignoring case and blanks; other text is reported as `Invalid boolean` (paste keeps the text so the form marks the cell; CSV import keeps it and lists the error with its `column`). Cut and Delete write `false`. Fill copies values unchanged.

Every path writes through `writeEdits` (section 36), so each edit is one undo step (section 27). Sorting uses the raw value (`"wip"`, `true`), not the label. The filter is a checklist that shows the labels (section 43), and find searches the labels (section 44).

Theme: no new tokens. The checkbox uses `--gridly-color-active-ring` for its tick fill and `--gridly-color-control-bg`, `--gridly-color-control-border` for the box.

## 40. Touch and IME input (#108)

**Verification limit.** No real phone, tablet or operating-system input method was available. Touch is checked with Playwright's touch emulation (`hasTouch`, `touchscreen.tap`, and DevTools `Input.dispatchTouchEvent` for holds, swipes and drags), IME with synthetic composition events and DevTools `Input.imeSetComposition` / `Input.insertText`, both in Chromium only. These go through the browser's own input pipeline but not through iOS Safari, Android keyboards, Gboard, Microsoft/Google IME, macOS input sources or a real Telex engine. The manual device checklist is in `docs/agents/testing.md`.

### Touch

Mouse and pen keep the mouse behavior. A touch pointer on a data cell does the following:

- **Tap** selects the cell and makes it active. A tap on the cell that was already active opens its editor. A second tap on the same cell within 400 ms does too (double tap). A tap on a read-only cell never opens an editor. On a checkbox column the same tap toggles the box instead (like Space), on a link or email cell the arrow button of the active cell opens the address, and on a select column it opens the select editor; the native picker then opens with the next tap, because browsers do not open one on programmatic focus.
- **Swipe** scrolls the grid natively and selects nothing. A finger that moves more than 10 px within 450 ms is a scroll, and the press is dropped. Cells set `touch-action: manipulation`, so scrolling and pinch zoom stay and the browser does not wait to see a double tap.
- **Long press** (450 ms without moving more than 10 px) starts a range selection at that cell. Dragging then moves the range's far corner; near or beyond an edge the grid scrolls (as for the mouse, #62). Lifting the finger ends it, and the selection stays. While it is selecting, the browser's pan is cancelled and the context menu is suppressed. The press does not open an editor or the row menu: on touch, use your own buttons for row actions (section 41).
- **Fill handle and column resize** work with touch: both handles set `touch-action: none` and use pointer events, so dragging them does not pan the grid. With a coarse pointer (`@media (pointer: coarse)`) the fill handle's hit area is 44 by 44 px, the resize handle's is 44 px wide, and cells and header cells are at least 44 px high. Text fields of the grid (cell editors and filters) are at least 16 px there, because Safari on iPhone zooms the page into smaller ones; give a custom editor the same size. The row height of a grid with `rowHeight` below 44 grows under a coarse pointer; the virtualizer measures rows, so scrolling is unaffected.
- **Non-passive `touchmove` listener.** To cancel the pan during a long-press selection (`touch-action` cannot change in the middle of a gesture), the grid registers one non-passive `touchmove` listener on its scroll container. Browsers wait for it before they start the first pan of a swipe; later moves are not held back.
- Not provided: pinch zoom behavior beyond the browser's, touch drag to reorder columns (use "Move left" and "Move right" in the column menu), and a range handle after the selection exists (long press again to start a new range).

### IME composition

- **In the editor,** a key event with `isComposing`, `keyCode` 229 or `key` `"Process"` does nothing: Enter confirms the composition and Escape cancels it, neither commits or cancels the cell. Safari fires `compositionend` before the Enter that confirmed the text, with `isComposing: false`; the `keyCode` 229 check covers it. The next Enter commits.
- **On a cell,** all grid shortcuts (arrows, Enter, F2, clipboard, undo) stay off during a composition, as before.
- **Typing on a cell.** With an editable active cell focused, a printable character (one character, no Ctrl, Meta or Alt) or the key that starts an IME composition opens the editor with an empty value and focus in it. The key is not cancelled: the browser delivers the character, or the whole composition, to the editor that now has focus (Vietnamese Telex, Japanese, Chinese; checked with simulated compositions only). Typing replaces the old value; Escape, or leaving the editor without typing, keeps it, also in a form with commit-on-blur. A custom editor (`renderEditor`) opens the same way and receives the value it always gets; the first character reaches it if it focuses an input on mount. Keys on a control inside a cell (a button, a link), read-only cells, and checkbox and plain select columns do nothing (Space still toggles a checkbox).
- Number editors open empty as well; in a form they are text inputs with a decimal keyboard, so a letter stays as invalid text (section 31).

## 41. Adding and deleting rows

```tsx
const form = useGridForm<Product>({
  initialData: products,
  columns,
  getRowId: (row) => row.id,
  createRow: () => ({ id: crypto.randomUUID(), name: "", price: null }),
  pasteOverflow: "addRows",
  onSubmit: async ({ changedRows, addedRows, deletedRows }) => {
    const { ids } = await save({ changedRows, addedRows, deletedRows });
    return { ids };
  },
});

<button onClick={() => form.addRows()}>Add row</button>
<Grid {...form.gridProps} />
```

`createRow`, `pasteOverflow` and `setRowId` are options of `useGridForm`, and props of a `Grid` that runs the form itself.

- **`createRow: () => TData`** makes a new row with an ID that no other row has. Without it no row can be added; `deleteRows` still works. The grid adds rows only when the user or your code asks for them.
- **Actions of the form:**

| Method | What it does |
| --- | --- |
| `addRows(count = 1)` | Adds rows at the end of the data. |
| `insertRow({ before: rowId })`, `insertRow({ after: rowId })` | Adds one row next to another in the data. |
| `duplicateRow(rowId)` | Adds a copy after the row. The ID comes from `createRow`, everything else from the row. |
| `deleteRows(rowIds)` | Deletes rows. IDs that are not in the data are left out. |

- Each returns a `GridRowsOutcome`: `{ status: "applied", rowIds }` with the added or deleted IDs, or `{ status: "rejected", reason }`. The reasons (`GridRowsRejectReason`) are `no-create-row`, `duplicate-id`, `invalid-id` (empty, or with spaces around it), `unknown-row` and `unstable-id` (`getRowId` depends on the position of the row, or the ID of a copy cannot be written). A rejected call changes nothing.
- Each is one undo step. They work without a grid on the page, and several calls in one event build on each other. `undo` needs a grid.
- **Focus:** the grid goes to the first cell of the first new row. When the row of the active cell is deleted, the row that takes its place becomes active.
- **With a sort or a filter,** new rows stand at the end, also when the filter does not match them, until the sort or the filters change. Otherwise an empty row would jump away or vanish at once. A deleted row that an undo brings back takes its sorted place; when a filter hides it, the grid says so. In the data an inserted row is where you asked for it.
- **In the grid:** the toolbar has "Add row" (section 52), and the right-click menu inserts, duplicates and deletes (section 53).
- **Paste past the last row:** `pasteOverflow: "clip"` (default) drops those rows. `"addRows"` adds a row for each with `createRow` and fills it, in the same undo step as the paste. A pasted row whose cells are all locked adds nothing.
- **Errors in new rows:** a new row starts without errors. A cell that still has its value from `createRow` is checked by `validate`, `schema` and `validateAsync` too, but its error is only in `form.errors`, and marked in the grid, after a `submit`, which it blocks. An edited cell shows its error at once. A cell without a rule of its own is checked against its cell type only once it was filled in. `validateAsync` runs for new rows too.
- **`addedRows` and `deletedRows`** are on the form and in the submission. A row that was added and deleted again is in neither. Deleted rows are given as they were in the original data. Errors of a deleted row do not block the submit; they return if the row does.
- **Real IDs:** when the server gives new rows their IDs, return `{ ids: { [temporaryId]: realId } }` from `onSubmit`. The rows, the undo history, the selection, the focus and an open editor follow. An ID that is taken, or a row that was not submitted, is left as it was with a message in the console: the rows are saved by then.
- **`setRowId: (row, rowId) => TData`** is the counterpart of `getRowId`. Gridly needs to write an ID for `ids` and for duplicates, and finds the field by itself when the ID is the value of one field. Pass `setRowId` for anything else, such as an ID made of two fields.
- **Use IDs from the row.** `getRowId: (row, index) => String(index)` cannot work once rows move; the actions refuse with `unstable-id`.
- **Not possible:** moving rows by dragging, and row actions in a read-only grid.

## 42. Cell types

`editor` picks a type. It decides how the value is shown, edited, checked, pasted, copied, sorted, filtered and written to CSV. A type with settings takes an object instead of the name: `editor: { type: "phone", country: "VN" }`. The settings are typed by `GridEditorSettings`.

| `editor` | The row holds | Empty value |
| --- | --- | --- |
| `"text"` | text | `""` |
| `"longtext"` | text with line breaks | `""` |
| `"number"` | a number | `""` after a cut or Delete, `undefined` after the editor |
| `"date"` | text, `YYYY-MM-DD` | `""` |
| `"datetime"` | text, `YYYY-MM-DDTHH:mm`, with no time zone | `""` |
| `"select"` | one value of `options` | `""` |
| `"multiselect"` | an array of values of `options` | `[]` |
| `"checkbox"` | a boolean | `false` |
| `"link"` | text, a web address | `""` |
| `"email"` | text, one email address | `""` |
| `"time"` | text, `HH:mm` | `""` |
| `"phone"` | text, such as `0901234567` | `""` |
| `"duration"` | a number of seconds | `""` |
| `"rating"` | a whole number, 0 to `max` | `""` |
| `"person"` | an ID, or with `multiple` an array of IDs | `""` or `[]` |
| `"file"` | an array of `{ name, url, size?, type? }` | `[]` |

Without an `editor`, a column with a `format` or a number in the cell is a `number`, anything else is `text`. Set `editor` whenever cells can be empty.

By default every type except `number` and `checkbox` accepts an empty cell. Use `required` (section 55), `validate` or `schema` to require a value or to allow an empty number. The default messages are in `labels.cells` (section 48).

- **Date and time.** The value is text from end to end, so no time zone can move it to another day, and it sorts as text. `Date` objects are not read. The editor is the browser's own date field, `<input type="date">` or `datetime-local`. A cell with text that is not a date opens as text instead, so it can be corrected. The cell shows the date in `locale`, such as "Feb 1, 2026".
- **Pasted dates.** These are read: `2026-02-01` (also with `/` or `.`), `1 Feb 2026`, `Feb 1, 2026`, month names in English and in `locale`, and numbers like `13/02/2026` that fit only one order. `01/02/2026` could be two dates, so it is an error ("Ambiguous date: use YYYY-MM-DD") until the column sets `dateOrder: "dmy"` or `"mdy"`. `locale` does not set the order. A `date` cell accepts a time of midnight and refuses any other. A `datetime` cell refuses seconds other than zero and any time zone.
- **`format` for numbers.** `{ style: "currency", currency: "USD", decimals? }` or `{ style: "percent", decimals? }` (`GridNumberFormat`). The row still holds a plain number: `1200.5`, and `0.45` for 45%. It changes only what is shown and read. `decimals` rounds what is shown, not the value, and the editor shows every digit.
- **Pasted amounts.** With a `format`, a paste reads what the cell shows: `$1,200.50`, `USD 1200.5`, `(1,200.50)` as a negative amount, `45%`. Another currency's symbol is an error. Without a `%` sign a pasted `45` in a percent column is the number 45, or 4500%; typed in the editor it means 45%. A number column without a `format` reads plain numbers only, so `1,200` stays an error.
- **Numbers that would change** are errors when pasted or imported: more digits than a number can hold. In a currency without decimals, `250,000` in `vi-VN` could be 250 or 250,000 and is an error too. A leading 0 is dropped, so `0901234567` is 901234567: keep phone numbers and codes in a text column.
- **`format: { style: "decimal" }`** reads and shows a plain number with the separators of the `locale`, such as `1.234,56`. A currency of `VND` also reads `đ`. When one value of a pasted or imported column only reads in the other notation, such as `1,234.50` in a `vi-VN` column, the values of that column that read both ways, such as `1.234`, are errors too.
- **Spaces** and invisible characters at the ends of pasted or imported text are dropped from `text` columns; `trim: false` on a column keeps them.
- **Vietnamese dates** such as `1 tháng 2, 2026` and `1 thg 2, 2026` are read.
- **`locale`** is a BCP 47 tag such as `"de-DE"`. It sets how dates and formatted numbers look, and which separators are read: `1.200,50 €`. The default is `"en-US"`. It does not follow the browser, so the server and the browser render the same text. Set it once for the table with `<Grid locale="vi-VN">`; a column's own `locale` wins. A form you run yourself takes it as `useGridForm({ locale })`, and `importCsv` and `exportCsv` as `options.locale`.
- **Copy** writes the date as stored, a formatted number as a plain number with the decimal separator of its `locale`, and the values of a multi-select with commas. All of them paste back as the same value. Between two formatted columns with another `locale` a copied number also stays the same, as long as you stay in the window. After a switch to another window, tab or app only text is pasted, so `1,234` copied from a German column is read as 1234 in an English one.
- **Long text.** The cell shows one line. The editor is a larger field that floats over the grid. Enter saves, Alt+Enter or Shift+Enter starts a new line, Escape cancels.
- **Link and email.** A click selects the cell, as everywhere. Ctrl/Cmd+click, Ctrl/Cmd+Enter on the cell or the arrow button in the active cell opens the address, a web page in a new tab. An address without `https://` gets it. Only `http`, `https` and `mailto` addresses become links, so a `javascript:` address is shown as text. A wrong address is reported as "Invalid link" or "Invalid email address".
- **Searchable select.** `searchable: true` on a `select` opens a list with a search field, for long lists. Search ignores case and accents: "da nang" finds "Đà Nẵng". Typing on the cell opens it. The arrow keys move, Enter or a click saves, Escape cancels, and Tab takes the option moved to. Only the options in view are in the DOM.
- **Multi-select.** The same list, with a box per option. Space or a click ticks an option. While searching, Enter ticks the option found; with an empty search it saves. Leaving the editor saves. The cell shows the labels with commas. A paste reads values or labels with commas between them, in quotes when one holds a comma. The order of the list does not matter for "changed": two lists with the same values are equal. A value that is not an option stays as an error and is listed in the editor, so it can be taken out.
- **Time.** Settings `hour12`, `min`, `max` (both `HH:mm`) and `step` in minutes (`GridTimeSettings`). A paste reads `8:30`, `8h30`, `8h`, `8:30 PM` and the Vietnamese `SA` and `CH`; a number alone, or seconds other than zero, are errors. The cell shows the time as `locale` writes it. The filter compares the stored text.
- **Phone.** Settings `country` (`"VN"`, `"US"`, `"GB"`, `"SG"` and other common ones), `format` (`"national"`, `"international"` or a pattern such as `"#### ### ###"`) and `store` (`"national"` or `"international"`) (`GridPhoneSettings`). With a `country`, `+84 901 234 567`, `(090) 123-4567` and `901234567`, which a spreadsheet cut the 0 from, are all read as `0901234567`. A number of another country keeps its `+`. Without a `country` the digits are kept as typed. Copy writes the number as shown, so that a spreadsheet keeps the leading 0.
- **Duration.** Settings `format` (`"h:mm"` or `"h:mm:ss"`) and `unit` of a number alone (`"minutes"` by default) (`GridDurationSettings`). A paste reads `1:30`, `1h30`, `90m`, `45s` and `1.5h`. Two parts such as `1:30` are hours and minutes, or minutes and seconds with `format: "h:mm:ss"`. The value is a number, so it sorts, filters and totals as one.
- **Rating.** Settings `max` (5), `icon` (`"star"`, `"heart"`, `"flag"`) and `color` (`GridRatingSettings`). A paste reads `4`, `4/5` and `★★★★`. In the editor the arrows and digits set the value, and a click on an icon saves it.
- **Person.** Settings `people` (`{ id, name, email?, avatar? }`), `multiple` and `display` (`"both"`, `"avatar"`, `"name"`) (`GridPersonSettings`). A paste reads an ID, a name or an email address. A name two people have is an error, not a guess. Copy writes the name, or the address for a shared name.
- **Settings of the older types.** `text` and `longtext`: `maxLength`, and for `text` `case` (`"upper"`, `"lower"`, `"capitalize"`). `number`: `format`, `min`, `max`, `unit` and `display: "bar"`. `date` and `datetime`: `dateOrder`, `min`, `max`, `dateStyle` (`"short"`, `"long"`) and `hour12`. `select` and `multiselect`: `options`, `searchable`, `allowNew`. `checkbox`: `display: "switch"` and `text`. `link`: `display: "domain"`. `email`: `domains`. A value outside them stays in its cell and is reported.
- **File.** Settings `upload`, `accept`, `maxFiles`, `maxSize` (bytes) and `display` (`"name"`, `"thumbnail"`) (`GridFileSettings`). Gridly sends nothing itself: it calls `upload(file)` and keeps the address it resolves with. Without `upload` the editor takes web addresses. Files can be picked or dropped on the editor, which shows the limits, a small picture of each image and a bar while a file uploads; "Done" saves, Escape cancels, and leaving the editor before an upload ends leaves that file out. Only `http`, `https`, `blob:` and paths of your site become links. Copy writes the addresses and a paste reads them back, with names taken from the addresses.
- **File preview.** A click on a file, in its cell or in the editor, shows it in a dialog over the page; Ctrl/Cmd+click opens it in a new tab. Images, video, audio, PDF and plain text (`.txt`, `.csv`, `.md`, `.json`, the first 100,000 characters) are shown by the browser itself; any other file gets "Open" (a new tab) and "Download". Text is read with `fetch`, so a file on another site needs CORS. A PDF is framed only when its address ends in `.pdf` (or is a `blob:` address with such a name); a browser without a PDF viewer, as on many phones, and a server that forbids framing show none. Arrows step through the files of the cell; Escape, × or a click beside the box closes.
- **Option colors.** An option can have a `color`, any CSS color: `{ value: "done", label: "Done", color: "#16a34a" }`. The cell and the searchable list show it as a tag with the classes `gridly-tag` (and, between the tags of a multi-select, `gridly-tag-comma`). The browser's own drop-down of a plain `select` shows no colors.
- **Custom cells.** `cell`, `renderEditor`, `validate` and `schema` of the column take precedence, as for the older types.

## 43. Column filters

`filterable: true` puts a filter in the column menu: a condition, and a value, two values or a checklist. The kind (`GridFilterKind`) follows the type of the column, and `filterKind` sets it by hand.

| Kind | Used for | Conditions, the first is the default |
| --- | --- | --- |
| `"text"` | `text`, `longtext`, `link`, `email` | Contains, Does not contain, Equals, Starts with, Is empty, Is not empty |
| `"number"` | `number` | Equals, Does not equal, Greater than, Greater than or equal, Less than, Less than or equal, Between, Is empty, Is not empty |
| `"date"` | `date`, `datetime` | Is on, Before, After, Between, Is empty, Is not empty |
| `"choice"` | `select`, `multiselect`, `checkbox` and booleans | Is any of (a checklist), Is empty, Is not empty |

Without an `editor` the first filled cell of the column decides.

The state (`columnFilters`, section 26) holds one value per column. "Contains" is a plain string, as before, so saved filters keep working; a string still applies to every kind. Everything else is a `GridFilterCondition`, plain JSON that can be stored or put in a URL:

```tsx
<Grid
  defaultColumnFilters={[
    { id: "price", value: { operator: "between", from: 10, to: null } },
    { id: "due", value: { operator: "before", value: "2026-03-01" } },
    { id: "status", value: { operator: "anyOf", values: ["open", null] } },
  ]}
/>
```

- **Operators** (`GridFilterOperator`): `contains`, `notContains`, `startsWith`, `equals`, `notEquals`, `greaterThan`, `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`, `before`, `after`, `between`, `anyOf`, `empty`, `notEmpty`.
- **Text** is compared without case. On `select` and `multiselect` it matches the value or the label. **Numbers** are typed as in the cell editor: in a percent column `45` and `45%` both mean 0.45, and `1.200,5` works with a German `locale`. The condition holds the plain number. **Dates** are `YYYY-MM-DD`; a `datetime` compares by its day. "Is on" matches any time on that day.
- **`between`** includes both ends, and `null` leaves one open.
- **`anyOf`** keeps the cells that hold one of the values; a multi-select needs one of them. `null` stands for an empty cell. An empty list keeps every row. The checklist shows the options of the column, the other values found in the data and "(Empty)" when a cell is empty. From nine values it has a search, and it draws at most 200 at once.
- A number or date condition leaves out cells that hold no number or date.
- An unfinished condition, such as "Greater than" without a number, filters nothing.
- Several filtered columns have to match together. There is no "or" between columns, and no filter over all columns; find (section 44) searches them all.

## 44. Find and replace

Ctrl/Cmd+F with the focus in the grid opens a bar at the top of the grid. It searches the displayed rows, also those outside the DOM, and the shown columns. `find={false}` leaves the shortcut to the browser. There is no method to open it from your own button yet.

- **Search:** it looks at what the cell shows and at the text a copy would give, so both `1,200` and `1200.5` find $1,200.50. For `select` and `multiselect` that includes the labels. With a custom `cell` renderer only the stored value is searched. Built-in checkboxes are left out. "Match case" and "Match whole cell" narrow it.
- **Move:** Enter goes to the next match, Shift+Enter to the previous one, round and round. The match becomes the active cell while the focus stays in the bar. Every match on screen has the class `gridly-cell-match`. Escape closes the bar and gives the focus back to the cell.
- **Replace** is there when a column is editable. "Replace" changes the current match and goes to the next one. "Replace all" changes every match as one undo step. The new text is read as a paste is: an invalid value stays in the cell as an error. Locked cells are skipped and counted. It edits the text a copy would give, so a match that is only in the shown text is not replaced. In a multi-select each choice is replaced on its own. Rows a filter hides are not searched and not changed.

## 45. Selecting rows

```tsx
<Grid
  data={people}
  columns={columns}
  getRowId={(row) => row.id}
  renderSelectionActions={({ rowIds, clear }) => (
    <button onClick={() => archive(rowIds).then(clear)}>Archive</button>
  )}
/>
```

- **On:** any of `rowSelection`, `defaultRowSelection`, `onRowSelectionChange` and `renderSelectionActions` shows a checkbox before every row. `selectableRows` turns the column on or off by itself. It is off by default. It also works in a read-only grid.
- **State:** `GridRowSelectionState`, an array of row IDs in the order of the data, controlled or uncontrolled as in section 26. It is separate from the selected cells. It survives sorting and filtering.
- **Keys and mouse:** click a box; Shift+click gives every row in between the same state; Shift+Space selects the row of the active cell. The box in the header selects the rows the filters leave and does not touch the others. With pages it selects the rows of the page (section 51).
- **With pages and no toolbar** the bar under the grid says how many rows are ticked, on all pages, and has a button to clear the selection. Not with `renderSelectionActions`, whose bar above the grid says it.
- **`renderSelectionActions(selection)`** fills a bar above the grid that shows the number of selected rows; with a toolbar, the toolbar becomes that bar (section 52). It gets `{ rowIds, clear }` (`GridRowSelectionContext`) and is called while at least one row is selected. `rowIds` also has selected rows that a filter hides, but no IDs that left the data. To delete the selected rows call `form.deleteRows(rowIds)`.
- **Not a data column:** the checkbox column stays at the left edge, 44 pixels wide, and copy, paste, fill, CSV and column settings skip it. With it on, `aria-colindex` counts it as column 1.

## 46. Totals

`summary` on a column shows a total in a row that stays at the bottom of the grid.

- **`GridSummaryKind`:** `"sum"`, `"average"`, `"min"`, `"max"` or `"count"`. `count` counts the filled cells of any type; the others use only the numbers and skip empty cells and invalid text. A sum is rounded to the precision of the values, so 0.1 + 0.2 is 0.3. The total uses the `format` of the column.
- **A function** `(rows: TData[]) => ReactNode` shows anything else.
- Totals cover the rows the filters leave and follow every edit. Give a stable function: it runs again when the rows or the columns change.

## 47. Loading and empty states

- **`loading`:** while there is no data, the grid shows grey placeholder rows. With data the rows stay. In both cases the table has `aria-busy`, and "Loading…" is read out. Pass `loading={false}` before and after, not only `true`, so the text has its place in the page.
- **`emptyState`:** shown in place of rows when `data` is empty and nothing loads, for example a text and a button. When filters hide every row, the "No matching rows" text shows instead.

## 48. Texts and translation

Every text the grid shows or reads out can be replaced with `labels`. What you leave out stays English.

```tsx
import { Grid, type GridLabelOverrides } from "@niano/gridly";

const vietnamese: GridLabelOverrides = {
  form: {
    save: "Lưu",
    discard: "Bỏ thay đổi",
    changedCells: (count) => `${count} ô đã sửa`,
  },
  menu: { hide: "Ẩn cột" },
};

<Grid labels={vietnamese} data={rows} columns={columns} getRowId={(row) => row.id} />;
```

- **Groups:** `grid`, `menu`, `filter`, `filterConditions`, `find`, `editor`, `form`, `draft`, `rows`, `toolbar`, `errors`, `cells`, `rowSelection`, `pagination`, `summary`, `server` and `view`. A text with a value in it is a function. `defaultLabels` has them all in English, and `GridLabels` is its type.
- **`cells`** holds the messages of the built-in cell types, such as "Invalid number". With your own `useGridForm`, pass the same `labels` to it, because the form makes those messages, and to a `GridErrorList` outside the grid.
- Keep the object outside the component or memoize it: a new one on every render works out the errors again.
- **`labels` does not change formats.** Dates and amounts follow the `locale` of the column (section 42).
- **Not covered:** the messages of `importCsv`, "Couldn't check this value" of a failed async check, and the texts of the browser's own date field and drop-down.

## 49. Keeping the draft: `persistDraft` and `warnOnLeave`

Both are options of `useGridForm`, and props of a `Grid` that runs the form itself. Both are off by default.

```tsx
const draft: GridDraftOptions = { key: `products-${userId}`, version: 1 };

<Grid data={products} columns={columns} getRowId={getRowId} onSubmit={save} persistDraft={draft} />;
```

- **Security:** a draft is plain text in the browser. Every script of the site and everybody who uses the browser profile can read it, and it stays until it is saved or discarded. Do not use `persistDraft` for secret data. When the user signs out, remove the item `gridly-draft:<key>` from the storage.

| `GridDraftOptions` | Meaning |
| --- | --- |
| `key` | Names the draft. Use one per table and per user. Give another key in the same render as the new rows: the old draft stays under the old key, the draft of the new key is loaded, and the undo history starts empty. Until new rows come, edits are stored under the old key. |
| `version` | Change it when the rows or columns change shape: drafts of another version are thrown away. |
| `storage` | `GridDraftStorage`: anything with `getItem`, `setItem` and `removeItem`. Default `localStorage`. |
| `onError(error)` | Called when the draft could not be written, for example because the storage is full. Without it the first error is logged. |

- **Written** within half a second of an edit, and when the page is closed or the form unmounts. Only the differences are stored: changed cells with their original values, added rows, and the IDs of deleted rows. Saving or discarding removes it. After a partial save only the unsaved rows stay in it.
- **Restored** after the first render, because a server has no browser storage. The undo history and the errors `onSubmit` returned do not come back.
- **Changed data:** a cell comes back only while its original value is still the same, and a deletion only while the row is. Everything else is left out and listed in `dropped`.
- **`form.restoredDraft`** (`GridRestoredDraft`, or `null`) has `savedAt` (a `Date`), the counts `cells`, `addedRows` and `deletedRows`, and `dropped`: `{ kind, rowId, columnId?, value?, reason }` (`GridDroppedDraftChange`). `kind` is `cell`, `added-row` or `deleted-row`. `reason` is `conflict` (the original changed, or the ID of an added row is in use), `missing` (the row or column is gone), `not-stored` (the value could not be written as JSON, such as a class instance) or `unreadable` (the storage holds an object or a list that the column cannot show). Without `persistDraft` it only reports changes that a new `data` array made impossible to keep. It is `null` again after `reset` or once something is saved. The default bar shows "Unsaved changes restored" and the number of changes that did not come back.
- **Two tabs** with the same key share one draft: the tab that writes last wins.
- **A new `data` array on `Grid`** keeps the draft, so rows can be fetched again. It moves onto the new rows by the rule above. What could not move stays in the storage until the next edit.
- **An empty table:** while `data` is `[]`, the draft waits for its rows. Rows added meanwhile are kept too.
- **`reset(nextData)`** of `useGridForm` drops the draft, also the stored one. There are two exceptions: a stored draft that still waits for its rows is restored onto them, and with another `key` the draft of that key is loaded.
- **A form that left the page** while it was saving does not change the draft of a newer form with the same key.
- **With `server`** (section 50) `persistDraft` is ignored, because the rows of the draft may not be loaded.
- **`warnOnLeave`:** the browser asks before the page is closed or reloaded with unsaved changes. The text is the browser's own. Moving between routes inside an app does not trigger it; check `form.isDirty` in your router for that.

## 50. Rows from a server: `useGridServerData`

For a table that is too large to load at once. The server sorts and filters, and blocks of rows load as the user scrolls.

```tsx
const orders = useGridServerData<Order>({
  getRowId: (row) => row.id,
  getRows: async ({ start, end, sorting, filters, signal }) => {
    const response = await fetch("/api/orders/search", {
      method: "POST",
      body: JSON.stringify({ start, end, sorting, filters }),
      signal,
    });
    if (!response.ok) throw new Error("Could not load");
    return response.json(); // { rows, rowCount, totals? }
  },
});

// Grid runs the form:
<Grid {...orders.gridProps} columns={columns} onSubmit={save} />;

// Or you do:
const form = useGridForm({ ...orders.formOptions, columns, onSubmit: save });
<Grid {...form.gridProps} />;
```

- **Options** (`UseGridServerDataOptions`): `getRows`, `getRowId`, `pageSize` (default 100, read once), `queryKey` (text for anything else the rows depend on, such as your own search field; another value starts from the top), and `sorting` and `columnFilters` with their `default*` and `on*Change` options, controlled or not as in section 26.
- **`GridServerRequest`:** `start`, `end` (not included), `sorting`, `filters` (section 43) and `signal`, which is aborted when nobody needs the rows any more.
- **`GridServerResult`:** `rows`; `rowCount`, the number of rows the filters leave; and optional `totals`, values by column ID for the totals row. Without a total from the server, the column shows the total of the loaded rows and says "Sum of loaded rows".
- **Result** (`GridServerData`): `gridProps`, `formOptions`, `rows` (loaded now, as the server sent them), `rowCount` (`null` before the first answer), `loading`, `error`, `sorting`, `columnFilters`, `retry()` and `refresh()`. `refresh` loads the rows in view again and keeps unsaved edits.
- **Failures:** when `getRows` rejects, the grid shows "Some rows could not be loaded" with a "Try again" button (`gridly-load-failure`). It does not try again by itself.
- **Editing:** edited rows stay in the draft while the user scrolls, sorts and filters, loaded or not. Added rows stand at the end until they are saved. After a submit that saved something, the rows in view load again. Until then, and while that fails, saved rows stay at the end.
- **`form.conflicts`** (`GridCellConflict`: a `GridCellChange` with `server`) lists edited cells whose value also changed on the server, as far as the server has sent the row since. The edit is kept, and a submit sends it: your server decides which one wins.
- **`form.rowConflicts`** (`GridRowConflict[]`) is the same for whole rows. `{ kind: "deleted-row-changed", rowId, server }`: the user deleted a row that has other values on the server now; `server` is that row, and `form.deletedRows` has it as the user saw it. `{ kind: "edited-row-deleted", rowId }`: the user edited a row that is not on the server any more. The second is only known while every row is loaded, without filters and `queryKey`. In a larger table the grid cannot tell a deleted row from one that is not loaded, so let `onSubmit` return an error for a row your server does not have.
- **`submission`:** `changes`, `changedRows`, `addedRows` and `deletedRows` are complete. `data` has only the loaded and the edited rows.

Without the hook, for a read-only table whose pages you load yourself:

- **`manualSorting`** and **`manualFiltering`** on `Grid` (default `false`): the rows are already sorted or filtered. The grid shows them as they are and reports what the user asks for through `onSortingChange` and `onColumnFiltersChange`.
- **An editable table needs the hook.** A new `data` array starts the form again or drops the edits of rows that are not in it, so loading a page would lose edits.
- **`filterChoices`** on a column (`GridSelectOption[]`) gives the values of a checklist filter, instead of those found in the data. Use it with or without the hook. A `select` column offers its `options` by itself.

Limits:

- **About 5,000 rows away from the view stay loaded.** Past that, the blocks that were in view the longest time ago are dropped, and load again when the user comes back. Edits are never dropped, and rows stay loaded while the active cell, an open editor, a selected range, a selected row, a deleted row or the next undo or redo step needs them. An older undo or redo step whose row is not loaded ends as a `conflict`.
- **The sort on the server has to end in a unique column.** Otherwise rows with equal values can change places between two requests, and a row shows up twice or not at all.
- **IDs of new rows have to be unique on the whole server.** The grid cannot check rows it has not loaded.
- **Ctrl/Cmd+A, find and replace, and the checkbox in the header** cover the loaded rows only, and the grid says so. Copy, paste and fill refuse to cross rows that are not loaded, and `form.deleteRows` refuses a call with a row that is not loaded (`unknown-row`). `form.goToCell` scrolls to an edited row that is not loaded any more and makes the cell active once it is there. It returns `false` and says so when the row was only loaded under another sort or filter, because its place is not known then.
- **`exportCsv`** writes the rows you give it; `rows` and `form.data` are not the whole table.
- **Number of rows:** browsers limit the height of an element, and rows past that limit cannot be reached. It has not been measured where that is.
- **Server rendering:** the first request starts in the browser, so the HTML from the server has placeholder rows only.

## 51. Pages

```tsx
<Grid
  data={people}
  columns={columns}
  getRowId={(row) => row.id}
  defaultPagination={{ pageIndex: 0, pageSize: 50 }}
  onSubmit={save}
/>
```

- **On:** either `pagination` or `defaultPagination` splits the rows into pages and shows a bar under the grid, inside the frame when there is a toolbar. Without them the grid is one scrolling list, as before. All rows are in the browser: pages do not make the first load smaller.
- **State:** `GridPaginationState`, controlled or uncontrolled as in section 26. A `pageIndex` past the last page shows the last page; the grid does not write the corrected value back.
- **`pageSizeOptions`** are the choices for the rows per page, by default 20, 50 and 100. The current size is always one of them. Another size keeps the first row shown in the page.
- **`renderPagination(pagination)`** replaces the bar. It gets `GridPaginationContext`: `pageIndex`, `pageSize`, `pageCount`, `rowCount` (rows the filters leave), `errorCount` (cells with an error on other pages) and `setPagination(next)`, which takes a part of the state. Return `null` to have no bar and place your own with controlled `pagination`.
- **Rows are still virtualized,** so a page can be large.

What covers all pages, and what only the page:

| All pages | The page |
| --- | --- |
| The draft: changes, errors, `isDirty` and one `onSubmit` for everything | Selected cells; they are cleared when the page changes |
| Sorting, filters, find and replace, totals, "Fit to content" | Arrow keys, Page Up and Down, Ctrl/Cmd+Home and End, Ctrl/Cmd+A |
| Paste: a longer block continues on the next pages | Copy, cut, Delete and drag to fill |
| Undo and redo | The checkbox in the header |
| Selected rows, and the row menu on one of them | |

- **Paste** follows the current sort and filters. When it wrote on other pages, a message says how many rows. The whole paste is one undo step. Past the last row of the last page, `pasteOverflow` decides as without pages (section 41).
- **Undo and redo, `form.goToCell`, `GridErrorList`, find, and new rows** open the page of their cell. An undo stays on the page when it changes something there. While other pages have errors, the bar shows their number as a button that goes to the next one.
- **Sorting or filtering** goes to the first page, unless you change `pagination` in the same update. An edit never changes the page, also when it moves its row to another one.
- **Row selection:** once every row of the page is selected, the bar offers to select the rows on all pages.
- **An open editor** saves its value when the user goes to another page with the bar, as with any click outside it.
- **Screen readers:** `aria-rowcount` and `aria-rowindex` count the rows of all pages. The bar is a `nav` element named "Pages".

Limits:

- **Not with `useGridServerData`.** Its rows load while the user scrolls, so the grid ignores `pagination` there. For a read-only table whose server sends pages, leave the pagination props out, pass one page as `data` with `manualSorting` and `manualFiltering` (section 50), and use your own page buttons.

## 52. Toolbar

```tsx
// Your own form: turn the toolbar on. A Grid that runs its form has it already.
<Grid {...form.gridProps} toolbar />

// Or say what is in it, with buttons of your own.
<Grid
  {...form.gridProps}
  toolbar={[
    "default",
    "|",
    { id: "import", label: "Import CSV", icon: <UploadIcon />, onSelect: openFile },
    "exportCsv",
  ]}
/>
```

`toolbar?: boolean | readonly GridToolbarItem[]`. One frame holds the toolbar, the grid and the pager.

| `Grid` | Toolbar by default |
| --- | --- |
| Runs its own form (an editable column) | On. Off with `actions={false}` or `renderActions`. |
| Read-only | Off |
| Gets `useGridForm(...).gridProps` | Off |

`true` is `["default"]`: undo, redo, add row, find, columns, discard and save. Entries:

| Entry | What it is | Left out when |
| --- | --- | --- |
| `"default"` | The default set, at this place | |
| `"undo"`, `"redo"` | Icon buttons | there is no form |
| `"addRow"` | Adds a row at the end | there is no `createRow` |
| `"find"` | Opens find and replace | `find={false}` |
| `"columns"` | The list of all columns, to hide and show | no column can be hidden |
| `"exportCsv"` | Downloads all rows of `data` with the shown columns, as `exportCsv` writes them. Not in the default set. With rows from a server: the loaded rows. | |
| `"discard"`, `"save"` | Always at the right end, after the status text. Discard shows while there is something to discard; Undo takes a discard back. | there is no form |
| `"\|"` | A separator. Leading, trailing and doubled ones go. | |
| `GridToolbarButton` | `{ id, label, icon?, onSelect, disabled? }` | |
| `GridToolbarCustom` | `{ id, render() }`: a control of your own, never collapsed | |

- **Status text:** changed cells, added and deleted rows, conflicts, a restored draft, "checking" and the outcome of the last save. It ends with "…" when it does not fit.
- **Narrow grids:** the toolbar measures itself and takes the first step that fits. (1) Your buttons with an icon, and Export CSV, lose their labels. (2) Every label goes except Save; the status text is only read out, the number of changes stands on Save, and buttons without an icon move into a three-dot menu. A save result or a restored draft then shows as a line under the toolbar. (3) Everything but undo, redo, add row and Save is in the three-dot menu, also Discard.
- **Ticked rows** (section 45): the toolbar becomes the bar for them: clear the selection, how many, Duplicate (with `createRow`), Copy and Delete (with a form). `renderSelectionActions` replaces Duplicate and Delete; Copy stays.
  - The buttons act on the ticked rows that pass the filters, on all pages, as the right-click menu does. When a filter hides ticked rows, the buttons say how many they act on, such as "Delete 3 of 5", and the hidden rows stay ticked. Where only icons fit, the number stands beside each icon. With rows from a server only loaded rows count.
  - Copy writes the shown columns of those rows as TSV, with the same text as a cell copy.
- **Size and classes:** `className` goes on the frame, so theme tokens set there reach all of it; the scrolling element inside keeps `gridly-grid`. A `height` as a number is the height of the grid, without the toolbar. A string such as `"100%"` or `"60vh"` is the height of the whole frame, and the grid takes the rest.
- **Keyboard and screen readers:** `role="toolbar"`, one Tab stop, arrows, Home and End move between the buttons. Disabled buttons keep the focus (`aria-disabled`). Buttons without a label have one for screen readers and as a tooltip. The three-dot menu closes with Escape, Tab or a press elsewhere. Controls of your own keep their own keys and Tab stops.
- **Server rendering** shows every label; the toolbar shrinks in the browser.
- **Texts:** the `toolbar` group of `labels`; Save and Discard are in `form`.

## 53. Right-click menu

Right-click, Shift+F10 or the menu key on a cell opens a menu (`role="menu"`).

| Items | When |
| --- | --- |
| Cut, Copy, Paste side by side, with their shortcuts | Copy alone, further down, in a read-only grid |
| Open link, first after the top row | A `link` or `email` cell with an address. It opens what Ctrl/Cmd+click opens. |
| Copy with headers | Always. The first line holds the header texts, for each selected block. |
| Clear contents (Del) | In an editable grid |
| Filter by "value", or "Clear filter" when the column is filtered | The column is `filterable`. Text, numbers and dates filter by "equals", choices by "is any of", an empty cell by "is empty". |
| Insert row above, Insert row below, Duplicate row | With `createRow` |
| Delete row | With a form |

- **On by default in an editable grid.** A read-only grid has it with `rowMenu={true}`. `rowMenu={false}` turns it off.
- **Your own items:** `rowMenu={({ rowIds, columnId }) => [{ id, label, icon?, onSelect, disabled? }]}`. They stand in a group above Delete.
- **The cells** it cuts, copies, clears and pastes into are the selected ones, or the active one while nothing is selected, exactly as with the shortcuts, undo included. Cut, Paste and Clear are disabled when no selected cell can change.
- **Paste** reads the clipboard, which a browser can ask about or refuse. The grid then says to press Ctrl+V (⌘V on a Mac), with the focus back in the cell.
- **Rows:** inside a selection the row items are for all its rows ("Delete 3 rows"). On a row with a ticked checkbox, duplicate and delete are for every ticked row that is shown, and insert adds one row next to the clicked one. Ticked rows a filter hides are left alone. With rows from a server there is "Add row at the end" in place of the two inserts.
- **Keyboard:** Up and Down go through all items, Left and Right through the top row. Escape and Tab close it and give the focus back to the cell.
- Text fields and links you render in a cell keep the browser's menu. The address of a built-in `link` or `email` cell opens the grid's menu; on a read-only grid without `rowMenu` it keeps the browser's. A long press selects cells and opens no menu.
- **Texts:** the `rows` group of `labels`, and `filter.clear`.

## 54. Checks across rows: `unique` and `validateRows`

```tsx
{ id: "sku", editable: true, unique: true }
{ id: "lineId", editable: true, unique: { within: ["order", "sku"] } }
{ id: "code", editable: true, unique: { message: "Code is taken" } }

useGridForm({
  ...,
  validateRows: (rows) =>
    total(rows) > 100
      ? rows.map((row) => ({ rowId: row.id, columnId: "share", message: "Over 100%" }))
      : [],
});
```

Both are checks of a form (`useGridForm`, or a `Grid` with an editable column; `validateRows` is a prop of `Grid` too). Their errors join `form.errors` with `source: "validation"`: the list, the count, `goToCell` and `submit` blocking work as for other errors. They are worked out from the draft, so undo, redo, typing the value back, deleting a row or `reset` clears them on every cell by itself. A cell's own `validate`, `schema` or type error wins over them, and they win over `validateAsync` and server errors.

**`unique`**

- No two rows may have the same value in the column. With `within` (column ids, read through their `accessorKey`), only rows that also have the same values there count as duplicates. An id no column has throws an error when the form renders.
- Every cell of a duplicate group gets the error, also in rows nobody edited, and in added rows before a submit.
- A group is an error only when at least one of its rows was edited (in this column or a `within` column) or added. Duplicates the original data already has do not block saving.
- Empty cells (`""`, `null`, `undefined`, `[]`) are not compared, also not in a `within` column. Deleted rows do not count.
- Values are compared as stored: `1` and `"1"` differ, text is not trimmed and case counts. Dates compare by time, lists of choices in any order, other objects by their JSON.
- The message is `labels.cells.duplicate` ("Already used in another row"), or your `message`.
- Cost: nothing until the first edit that needs it. That edit reads every row once for each `unique` column it is about, its `within` columns included: for 1,000,000 rows about half a second per column, and up to about a second and a half with `within`. Later edits of cells only move the edited rows. Added rows are compared in every `unique` column. Adding or deleting rows, `reset` and new data read every row again on the next look.

**`validateRows(rows, context)`** (`GridValidateRows`)

- `rows` is the draft without deleted rows (`form.data`). The draft can hold values that are not valid yet, such as text in a number cell. Return one `{ rowId, columnId, message }` per wrong cell, of any row; entries with an unknown row or column are ignored.
- `context.getRowId(row)` gives a row's id; `context.changedRowIds` has the ids of edited and added rows.
- It runs each time the rows change while the draft differs from the original data, and not while nothing is changed. It does not run again because something outside the rows changed. **It reads every row**: keep it cheap for large tables.
- Every error it returns blocks, also on rows nobody edited. To leave old data alone, as `unique` does, return errors only when a row of the problem is in `changedRowIds`.

**Rows from a server:** only the loaded rows (and rows with changes) are compared. Ask the server about the rest with `validateAsync` (section 35).

## 55. Required columns: `required`

```tsx
{ id: "name", editable: true, required: true }                     // empty is an error, *
{ id: "age", editable: true, editor: "number", required: false }   // empty is fine, no *
{ id: "team", editable: true, validate: (v) => (v === "" ? "Pick a team" : null) } // * by itself
```

- **The mark.** In a form, the header of an editable column that does not take an empty cell has a red `*` after its text (class `gridly-header-required`, tooltip `labels.cells.required`), and its `<th>` has `aria-required="true"`. The name of the sort button does not change. Read-only grids and columns have no mark.
- **Found out from the rules.** Without `required`, the grid asks the rule of the column (`validate`, else `schema`, else the default of its type) about the value that clearing the editor writes: `undefined` for a number, `false` for a checkbox, `[]` for a multi-select, `""` for the others. `validate` is called with `undefined` as the row; one that throws on that gets no mark. So keep `validate` free of side effects. `unique`, `validateAsync` and `validateRows` do not count.
- **`required: true`** makes an empty cell an error with `labels.cells.required` ("Required"), before `validate` and `schema`, which then never see one. A cell of a new row that nobody filled in is checked too, on a submit. A `select` has no "No selection".
- **`required: false`** makes an empty cell fine without asking them. It lets a `number` column be empty: after Delete, a paste or `importCsv` the cell holds `""`, and after its editor was cleared `undefined`.
- **Empty** is `""`, only spaces, `null`, `undefined` or `[]`. `false` in a checkbox is a value.
- **No mark wanted:** `.gridly-header-required { display: none }`.
