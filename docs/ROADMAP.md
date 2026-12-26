# Gridly — Roadmap

## Product target

Help React developers who use shadcn/ui turn a data table into a form: edit, paste from Excel, validate per column and submit thousands of rows without writing the glue code themselves.

The goal, success measures, product decisions and non-goals are in `docs/agents/product.md`. Gridly still targets 10,000 rows and does not expand into a spreadsheet/workbook product.

## Delivery phases

Phases run in order and take precedence over the MVP lists and week plan below. Work marked "no issue yet" needs a backlog issue before it starts.

### Phase 1 — Solid foundation
- Fix focus and keyboard navigation: after a click, arrow keys and clipboard shortcuts must work (GRID-024).
- Connect `Grid` to the undo/redo history in core (GitHub issue 59; done).
- Add drag to fill (GitHub issue 57; done). Each fill is one undo step and follows the same validation and read-only rules as paste.
- Cover all three with integration and real-browser tests (GRID-025, GRID-026).

**Exit criteria:** verified in a real browser, a user can click a cell, then navigate, edit, paste and undo using only the keyboard; they can also drag to fill a range and undo it in one step.

### Phase 2 — Table as a form
GRID-031 to GRID-038 are done. The forms are documented in `docs/API.md` sections 30 to 35 (`useGridForm`, `GridErrorList`), the exit criteria run in a real browser in `e2e/bulk-edit.spec.ts`, and `/docs/bulk-edit` builds the flow step by step.
- Track changed cells and collect edits until submit (GRID-032).
- Keep a grid-wide error list that stays attached to the right rows through sorting and filtering (GRID-034, GRID-035).
- Define submit behavior, including errors in rows hidden by a filter (GRID-036).
- Add async validation per column (GRID-037).
- Define how multi-cell paste and drag to fill treat invalid values; invalid values are kept and reported as cell errors (GRID-033, GRID-041).

**Exit criteria (met, GRID-038):** a user can paste a block containing errors, find and fix them, and submit all changes once.

### Phase 3 — Into users' hands
- Default theme with its own palette and dark mode (GRID-039; done, see `docs/API.md` section 24).
- Optional `shadcn.css` that maps shadcn/ui tokens to the grid's (done; see `docs/API.md` section 24). It does not replace the default theme.
- Select and checkbox editors built into `@niano/gridly` (done; see `docs/API.md` section 39).
- Date editor built into `@niano/gridly` (done), with date and time, currency, percent, long text, link, email, searchable select and multi-select; see `docs/API.md` section 42. How the types fit together: `docs/cell-types-design.md`.
- 10,000-row performance report (GRID-027; done, see `docs/performance.md`).
- Package build, clean consumer fixture and documentation (GRID-028, GRID-029, GRID-030).
- Publish the npm beta (Milestone 2).

**Exit criteria:** a developer new to Gridly builds a bulk-edit table from the published docs in under 30 minutes.

### 0.3.0: a whole table as a form
Requested by the owner. All of it is in `docs/API.md`.
- Rows: add, insert, duplicate and delete, a row menu, and paste past the last row (done; section 41).
- A toolbar that shrinks to the width of the grid, and a fuller right-click menu (done; sections 52 and 53).
- Cell types (done; section 42), locks per row and `validate` with the row (done; sections 18 and 19).
- Filters by type, sorting by several columns, find and replace (done; sections 43 and 44).
- Row selection, totals, header groups, fit to content, loading and empty states (done; sections 29 and 45 to 47).
- Pages for rows in the browser (done; section 51). Not with `useGridServerData`.
- Texts in any language through `labels` (done; section 48).
- Partial saves, drafts that survive a reload, and a warning before leaving (done; sections 34 and 49).
- Rows that load, sort and filter on a server (done; section 50). Not measured: how many rows a browser can show at most.
- React 18 (done), tested in CI beside React 19.

### After the beta
Prioritize by user feedback; the product is first finished to the owner's own needs, and feedback from other users is collected afterward. Column pinning, resizing and reordering were moved forward on 2026-12-20 and are done; other additions remain.

## MVP feature scope

### Must have
- One grid and one dataset.
- Stable row and column IDs.
- Cell-based editing.
- Text and number editors initially.
- Runtime validation.
- Keyboard navigation.
- Cell and range selection.
- TSV copy/paste.
- Sorting and filtering.
- Row virtualization.
- Undo/redo.
- Responsive and accessible interaction basics.
- Documentation and live playground.

### Should have
- Select editor (done) and date editor (done).
- CSV import/export (done).
- Column resizing and pinning (done).
- Custom cell renderer/editor examples.

### Nice to have
- Column reordering (done).
- Dark theme (done).
- Additional editor types (done; `docs/API.md` section 42).

### Not in MVP
- Formula engine.
- Multiple sheets.
- Collaboration.
- Backend persistence (since 0.3.0 a table can load its rows from the app's own server).
- WebSocket synchronization.
- Excel-compatible workbook import/export.

## Original six-week MVP plan

Kept for reference and for the exit criteria of existing GRID issues. The delivery phases above set the current order.

### Week 1 — Foundation and package boundaries
- Create pnpm workspace.
- Create `packages/core`, `packages/react`, and `apps/playground`.
- Configure TypeScript strict mode, linting, formatting and tests.
- Verify TanStack Table V9 and TanStack Virtual APIs and compatible versions.
- Build a minimal proof-of-concept: table model, row rendering and virtualization.
- Ensure the playground imports the React package through workspace exports.

**Exit criteria:** monorepo builds; playground renders a basic grid using the package boundary.

### Week 2 — Data engine and editing
- Define row, column and cell identity types.
- Implement data update and batch update boundaries.
- Implement active-cell editing lifecycle.
- Add text and number editors.
- Integrate RHF for the active editor only.
- Add Zod validation.
- Define commit, cancel, blur and invalid-value behavior.

**Exit criteria:** edit, validate, commit and cancel a cell without creating a form for every cell.

### Week 3 — Focus, selection and keyboard
- Implement active cell and focus management.
- Integrate supported TanStack selection functionality if it meets requirements.
- Implement range selection where needed.
- Add arrow, Enter, Escape, Tab and Shift+Tab behavior.
- Handle sorting/filtering without losing stable cell identity.
- Handle IME composition safely.

**Exit criteria:** core keyboard navigation and selection work with stable row IDs.

### Week 4 — Clipboard, transactions and table features
- Implement TSV parser and serializer.
- Add copy, cut and paste.
- Support multi-cell paste as one transaction.
- Implement undo/redo.
- Add sorting and filtering.
- Define behavior for paste beyond current dataset bounds.

**Exit criteria:** a multi-cell paste can be undone in one action; sorting and filtering remain coherent with focus/selection.

### Week 5 — Virtualization and performance
- Complete row virtualization.
- Add configurable overscan.
- Profile 10,000-row datasets.
- Investigate rerenders and expensive sorting/filtering.
- Add a reproducible benchmark page and document test conditions.
- Test large paste operations.

**Exit criteria:** only visible rows plus overscan are mounted; measured performance results are documented.

### Week 6 — Quality, docs and release preparation
- Add unit, integration and E2E coverage for critical flows.
- Verify keyboard accessibility and visible focus.
- Document public API and customization.
- Test package build and TypeScript declarations.
- Pack and install the package in a clean consumer fixture.
- Deploy the Next.js playground.
- Prepare README, architecture notes and demo video.

**Exit criteria:** a new project can consume the built package from a tarball; the live demo and documentation explain supported features and limitations.

## Deliverables

- Live Next.js playground.
- Public Git repository.
- README with installation and usage examples.
- Architecture document.
- Public API reference.
- Performance report for 10,000 rows.
- Tests for core logic and critical user flows.
- Short demo video.

## Release milestones

### Milestone 0 — Internal package
The playground consumes the package through workspace exports.

### Milestone 1 — Local consumer proof
A clean fixture project can install and run the packed package.

### Milestone 2 — Public beta
Publish an initial version only after API, styling, SSR and compatibility checks pass.

The public beta is part of the product goal and closes Phase 3.
