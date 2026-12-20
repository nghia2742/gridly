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

## Product decisions

- **Ready-made UI, not headless.** Gridly ships a `Grid` component that works out of the box. There is no public headless API.
- **shadcn/ui is the default look, not a runtime dependency.** The default theme reads shadcn design tokens, with fallback values. Packages must not import shadcn/ui or require Tailwind.
- **Behavior ships through npm; editors ship through a shadcn registry.** Select, date picker and checkbox editors are copied into the consumer's project and plug in through `renderEditor`.
- **Collect changes, then submit once.** This is the default editing model. `data` stays consumer-owned.

These are directions, not a description of current behavior. `docs/API.md` describes what exists today.

## Scope

Existing MVP scope, still required:

- One grid instance / one dataset per view.
- Target dataset: 10,000 rows.
- Cell-based editing.
- Keyboard navigation and focus management.
- Cell/range selection.
- Copy, cut, and paste using TSV.
- Sorting and filtering.
- Row virtualization.
- Validation for editable cells.
- Undo/redo with transaction-based history.
- Accessible interactions and documented limitations.

Added by the product goal:

- Tracking of changed cells, a grid-wide error list, and submit.
- Sync and async validation per column.
- Default theme based on shadcn tokens, including dark mode.
- shadcn registry editors.
- Public npm beta.

After the beta, guided by user feedback: drag to fill, column pinning, other additions.

## Explicitly out of scope

- Headless API.
- Dedicated MUI or Ant Design support.
- Feature parity with AG Grid or similar products.
- Formula engine.
- Multiple sheets/workbooks.
- Real-time collaboration.
- Server persistence or database integration.
- WebSocket synchronization.
- Excel file fidelity.
- Enterprise permissions and audit logs.
