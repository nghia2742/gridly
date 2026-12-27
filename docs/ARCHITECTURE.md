# Gridly — Architecture

## 1. Goals

Gridly is a reusable React data-grid library. Rows are virtualized and tested up to 1,000,000 in the browser.

The architecture must support:
- Cell-based editing.
- Keyboard navigation.
- Cell and range selection.
- Clipboard copy/cut/paste.
- Sorting and filtering.
- Row virtualization.
- Validation.
- Undo/redo.
- Custom renderers, editors and styling.
- Use in a consumer project without Next.js.

The architecture should remain small enough for one maintainer.

## 2. Packages

```text
apps/playground  ──>  @niano/gridly  ──>  @niano/gridly-core
                      React: Grid,        no React, no browser:
                      useGridForm         updates, history, TSV/CSV, ranges
                      @niano/gridly-themes   optional CSS, on its own
```

| `packages/react/src/` | What is in it |
|---|---|
| `components/` | `Grid`, the engine, rows, cells, editors, public types |
| `cellTypes/` | What each cell type stores, shows, reads and compares |
| `rowModel/`, `rowSelection/`, `pagination/` | Sorting, filtering, pages, selection |
| `virtual/` | Which rows and columns are mounted |
| `focus/`, `state/` | Active cell, controlled and uncontrolled state |
| `clipboard/`, `fill/`, `find/`, `data/` | The edits and the one write path |
| `form/`, `draft/`, `server/` | `useGridForm`, stored drafts, server rows |
| `columns/`, `filter/`, `toolbar/`, `rows/` | Headers, menus, filters, toolbar, row menu |

## 3. Boundaries

- `core` must not import React, Next.js or browser-only APIs.
- `react` must not import Next.js APIs.
- Themes can be overridden without Tailwind.
- The playground imports the library through the package exports, as a consumer does.

## 4. State ownership

Keep each state domain under one authoritative owner.

| State domain | Owner |
|---|---|
| Source data | Consumer via `data`; a grid with an editable column keeps a draft in a form and returns it through `onSubmit` (`docs/API.md` section 36) |
| Row and column model | Gridly React layer (`rowModel/`, `columns/`) |
| Sorting/filtering | Gridly React layer; controlled or uncontrolled |
| Cell selection | Gridly React layer (`rowModel/selection.ts`); controlled or uncontrolled |
| Row selection | Gridly React layer; controlled or uncontrolled |
| Page | Gridly React layer (`pagination/`); controlled or uncontrolled |
| Added and deleted rows | The form (`useGridForm`), as transactions in the same history |
| Active cell / focus | Gridly React interaction layer; controlled or uncontrolled |
| Column pinning / order | Gridly React layer; controlled or uncontrolled |
| Column widths | Gridly React layer; controlled or uncontrolled |
| Editing session | The open editor; no other cell has state |
| History | Gridly core transaction/history layer |
| Virtual range | `packages/react/src/virtual/` |

Do not create duplicate writable state for the same concept. In particular, selection and active focus are related but not interchangeable. Active cell, cell selection, row selection, sorting, column filters, column widths, pinned columns and column order each have single-owner controlled/uncontrolled modes; see `docs/API.md` section 26.

## 5. Core interaction concepts

### Focus
The cell that currently receives keyboard navigation and focus.

### Selection
The selected cell or rectangular range. Selection may include cells that are not currently focused.

### Editing
The cell whose value is currently being edited.

These must be modeled separately. A focused cell is not necessarily selected, and a selected cell is not necessarily being edited.

Use stable cell identity:

```ts
type CellAddress = {
  rowId: string;
  columnId: string;
};
```

Do not persist row indexes as cell identity because sorting and filtering change visual positions.

## 6. Data flow

A typical edit follows this flow:

1. User focuses a cell.
2. User enters edit mode.
3. React mounts the active editor.
4. The editor keeps the typed text and its error.
5. A built-in check, a column `validate` function or a column `schema` (Zod 4 or any `safeParse`-shaped validator) checks the proposed value.
6. Gridly turns the edit into immutable next data and one transaction.
7. History records the transaction as one undo step.
8. Gridly calls `onDataChange` with the next data; in a grid with an editable column that callback belongs to the form, which keeps the draft until `onSubmit`.
9. The consumer updates `data`, and the relevant table and cell views update.

Cut, Delete, paste, replace and drag to fill convert their own values, then follow steps 6 to 9. They keep values that are not valid, and the form lists them as errors. In a grid with an editable column the form supplies `onDataChange` and keeps the changed cells, invalid values and async results beside the data until `onSubmit`; see `docs/API.md` sections 30 to 36. A grid with no editable column has no editing at all.

The consumer remains the source of truth and may reject or delay an update; the grid then keeps showing the previous rows. Undo and redo compare each recorded step with the current data before applying it. See `docs/API.md` sections 26 and 27.

## 7. Transactions and history

Represent committed changes as transactions rather than unrelated state mutations.

A transaction should contain enough information to apply and reverse the operation, such as:
- Stable row and column identifiers.
- Previous value.
- New value.
- Rows added or deleted, with their place in the data.
- Operation metadata where needed.

Batch paste should be one transaction so a single undo reverses the entire paste.

Do not implement collaborative conflict resolution or persistent event sourcing in the MVP.

## 8. Virtualization and performance

- Virtualize rows; never mount every row.
- Calculate the virtual row range from the final displayed row model after sorting and filtering.
- Render visible rows plus a configurable overscan.
- Keep column and row identifiers stable.
- Avoid broad state subscriptions that rerender the whole grid after one cell changes.
- Profile before adding memoization or complex caching.

Virtualization reduces DOM work; it does not automatically make sorting, filtering, validation, or data updates cheap. Benchmark those operations separately.

Record benchmark conditions:
- Browser and version.
- Device or machine.
- Dataset shape and size.
- Enabled features.
- Operation being measured.
- Measurement method and results.

Do not publish FPS or latency claims unless measured reproducibly.

## 9. Public API principles

The public API should be consumer-oriented, not a mirror of internal implementation.

Design for:
- Generic row data types.
- Stable row IDs.
- Typed column definitions.
- Controlled/uncontrolled behavior with clear contracts.
- Custom cell renderers and editors.
- Callbacks for committed changes and relevant state changes.
- Optional styling and class-name hooks.

Do not expose internal stores or require consumers to understand internal transaction classes. Avoid making a dependency's types the only way to configure Gridly unless it is intentionally part of the public contract.

See `API.md` for the current API contract.

## 10. SSR and browser boundaries

- Package modules must be safe to import in server environments.
- Do not read `window`, `document`, `navigator`, or clipboard APIs at module initialization.
- Initialize DOM behavior after mount or in event handlers.
- Test the playground with Next.js SSR and hydration.
- Clipboard access must have a fallback and documented browser requirements.

What this means for apps, and how `pnpm consumer` checks it, is in `docs/API.md` section 38. Browser requirements are in the README under "Supported environments" and "Known limitations".

## 11. Styling

- Default styles are optional and documented.
- Use CSS variables for theme customization.
- Use semantic class names.
- Do not require Tailwind in consumer applications.
- Keep playground-specific styling out of published package code.

## 12. Testing and release

| Layer | Covers |
|---|---|
| Core unit tests | Data operations, history, selection, TSV and CSV |
| React integration tests | Editing, focus, selection, custom editors, controlled state, virtualization |
| Playwright (`e2e/`) | Keyboard, clipboard, paste and undo, sorting, filtering, validation |
| `pnpm consumer` | The packed packages in a clean project, with SSR and hydration |

See [`docs/agents/testing.md`](agents/testing.md). Releases follow [`docs/RELEASE.md`](RELEASE.md) and [`CHANGELOG.md`](../CHANGELOG.md).
