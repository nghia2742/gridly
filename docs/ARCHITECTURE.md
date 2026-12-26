# Gridly — Architecture

## 1. Goals

Gridly is a reusable React data-grid library designed initially for a 10,000-row dataset.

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

The architecture should remain small enough for a solo portfolio project.

## 2. High-level structure

```text
gridly/
├── apps/
│   └── playground/              # Next.js consumer/demo
├── packages/
│   ├── core/                    # Framework-independent logic
│   │   └── src/
│   │       ├── data/            # Updates, batches and transactions
│   │       ├── history/         # Undo/redo
│   │       ├── selection/       # Range and fill calculations
│   │       ├── clipboard/       # TSV and CSV
│   │       └── types/
│   ├── react/                   # React components and the row model
│   │   └── src/
│   │       ├── components/      # Grid, editors, public types
│   │       ├── data/            # Turns cell edits into next data
│   │       ├── clipboard/       # Copy, cut and paste
│   │       ├── fill/            # Drag to fill
│   │       ├── columns/         # Header, menu, resize, reorder
│   │       ├── drag/            # Pointer tracking and auto-scroll
│   │       ├── focus/           # Active cell and DOM focus
│   │       ├── csv/             # CSV import and export
│   │       ├── state/           # Controlled/uncontrolled state
│   │       ├── testing/         # Shared test helpers
│   │       └── index.ts
│   └── themes/                  # Optional default styles
│       └── src/
└── docs/
```

The package split is a logical boundary. It is acceptable to keep some modules together initially if extracting them would add needless complexity. Do not create empty abstractions just to fill the folder tree.

## 3. Package responsibilities

### `packages/core`

Framework-independent modules:
- Row/cell identity and types.
- Data update operations.
- Batch updates and transactions.
- Undo/redo history.
- TSV and CSV parsing and serialization.
- Comparing two versions of the rows into cell changes (`diffRows`), used by form mode.
- Selection range and fill calculations that the table library does not supply.

It must not import React, Next.js, or browser-only APIs.

### `packages/react`

React integration:
- Public `Grid` component.
- Form mode: `useGridForm` (changed cells, kept invalid values, async checks, submit) and `GridErrorList`, built on the same edit path as `Grid`.
- CSV import and export helpers.
- Shared cell-value parsing and validation used by editors, cut, paste and fill.
- React hooks and adapters.
- Cell and row rendering.
- Active editor lifecycle.
- Focus management, keyboard navigation and DOM integration.
- The row model (sorting, filtering, pages, cell selection) and the TanStack Virtual adapter.
- Custom renderer/editor extension points.

It must not import Next.js APIs.

### `packages/themes`

Optional default CSS:
- CSS variables/design tokens, with a light and a dark palette.
- Default grid styles.
- Focus, selection, hover and validation states.

Consumers must be able to override styles without adopting Tailwind.

### `apps/playground`

- Next.js demo.
- Example datasets and column definitions.
- Feature demonstrations.
- Performance test page.
- Accessibility and keyboard demonstrations.

The playground must import the library through workspace package exports, just as a real consumer would.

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
| Editing session | React integration; RHF for active editor only |
| History | Gridly core transaction/history layer |
| Virtual range | TanStack Virtual integration |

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
4. RHF manages the active editor's input lifecycle.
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

- Virtualize rows; do not mount all 10,000 rows.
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

Do not expose internal stores or require consumers to understand internal transaction classes. Avoid making TanStack-specific types the only way to configure Gridly unless that dependency is intentionally part of the public contract.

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

## 12. Testing boundaries

Core unit tests:
- Data operations.
- Transactions and history.
- Selection calculations.
- Navigation calculations.
- Clipboard parser/serializer.

React integration tests:
- Editing lifecycle.
- Focus and selection.
- Custom editors/renderers.
- Controlled and uncontrolled modes.
- Virtualized rows.

Playwright:
- Keyboard navigation.
- Clipboard flows.
- Multi-cell paste and undo.
- Sorting/filtering interactions.
- Validation errors.
- Importing the package through the playground consumer.

These run from `e2e/` (see `docs/agents/testing.md`).

## 13. Release boundary

Before publishing:
1. Build the packages.
2. Generate declarations.
3. Verify package exports.
4. Pack the package.
5. Install the tarball in a clean fixture project.
6. Test a minimal consumer app.
7. Verify SSR import behavior.
8. Publish with semantic versioning and a changelog.

Steps 1 to 7 run in CI (`build`, `test` and `consumer` jobs). The full procedure is in [`docs/RELEASE.md`](RELEASE.md), and the changelog is [`CHANGELOG.md`](../CHANGELOG.md).
