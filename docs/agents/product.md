# Product direction

Gridly is a reusable React data-grid library with a Next.js playground.

## Product goal

Approved 2026-12-20. Delivery order is in `docs/ROADMAP.md`.

> Gridly lets React developers who use shadcn/ui turn a data table into a form: edit, paste from Excel, validate per column and submit thousands of rows without writing the glue code themselves.

**Success by 2027-03-20:**

- A developer new to Gridly builds their first bulk-edit table (paste, per-column validation, submit) in under 30 minutes.
- At least 3 projects by people outside the project use Gridly for real work.

**Target user:** a React developer on shadcn/ui who would otherwise combine TanStack Table, React Hook Form and Zod by hand, and build multi-cell copy/paste and range selection on top.

**Riskiest assumption (untested):** these developers find the glue code painful enough to add a dependency. Test it with about 5 of them, using a short demo and sample code, before starting Phase 2 of the roadmap.

## Principles

Set by the owner on 2026-12-26. Many libraries do something similar, so Gridly has to be clearly better at these:

- **Docs show first.** Visual and easy to follow. A live demo and its code belong together, pages share one structure, and text is short. Treat the docs as part of the product.
- **Little code, few steps.** The common case works with a few lines.
- **Still dynamic.** The short way has options and escape hatches, so an app never has to leave it for a custom need.

## Product decisions

- **Ready-made UI, not headless.** Gridly ships a `Grid` component that works out of the box. There is no public headless API.
- **Gridly has its own default look; shadcn/ui is an optional theme.** Packages must not import shadcn/ui or require Tailwind. An opt-in stylesheet, `@niano/gridly-themes/shadcn.css`, maps shadcn design tokens to `--gridly-*` tokens. The docs site and playground use shadcn/ui as their design system.
- **Behavior and editors ship through npm, in the Gridly component.** The ten cell types (`docs/API.md` section 42) are built into `Grid` and chosen with a column's `editor`. There is no shadcn registry. `renderEditor` stays the way to plug in anything else, including shadcn/ui controls.
- **Collect changes, then submit once.** This is the default editing model. `data` stays consumer-owned.

These are directions, not a description of current behavior. `docs/API.md` describes what exists today.

## MVP scope

The MVP is the public npm beta. It is complete when a developer can build a bulk-edit table from the published docs: load rows, edit or paste, fix errors, and submit once.

**Grid foundation**

- One grid instance / one dataset per view.
- Target dataset: 10,000 rows, with row virtualization. Larger tables load their rows from a server (`docs/API.md` section 50).
- Stable row and column IDs.
- Sorting and filtering.

**Editing and interaction**

- Cell-based editing with built-in text, number, select and checkbox editors.
- Keyboard navigation and focus management.
- Cell/range selection.
- Copy, cut, and paste using TSV, compatible with pasting from Excel.
- Drag to fill: copy one cell, or repeat a selected pattern, into adjacent cells.
- Undo/redo with transaction-based history; a multi-cell paste or fill is one step.

**Table as a form**

- Sync and async validation per column.
- Tracking of changed cells until submit.
- A grid-wide error list that stays attached to the right rows through sorting and filtering.
- Submitting all changes once.

**Default UI**

- Default theme with its own color palette, including dark mode.
- Built-in select, checkbox and date editors (done).
- Accessible interactions and documented limitations.

**Release**

- Installable npm beta, tested in a clean consumer project.
- Documentation, live playground and a 10,000-row performance report.

### After the MVP

Prioritized by user feedback. Column pinning, resizing and reordering were planned here but moved forward on 2026-12-20; see `docs/API.md` section 29. Version 0.3.0 adds more that was not in the MVP: rows that can be added and deleted, more cell types, typed filters, find and replace, row selection, totals, translation, partial saves, stored drafts and rows from a server. The list is in `docs/ROADMAP.md`.

CSV import/export and custom cell renderers/editors already exist. Keep them working, but do not extend them for the MVP beyond what the built-in editors need.

## Explicitly out of scope

- Headless API.
- Dedicated MUI or Ant Design support.
- Feature parity with AG Grid or similar products.
- Formula engine.
- Multiple sheets/workbooks.
- Real-time collaboration.
- Server persistence or database integration. Gridly calls the functions the app gives it (`onSubmit`, `getRows`) and sends no requests itself. `persistDraft` keeps a draft in the user's browser only.
- WebSocket synchronization.
- Excel file fidelity.
- Enterprise permissions and audit logs.
