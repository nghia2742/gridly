# Gridly — Roadmap

## Product target

Build a portfolio-quality, reusable React data grid library with a Next.js playground.

The MVP targets 10,000 rows and demonstrates frontend engineering depth without expanding into a spreadsheet/workbook product.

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
- Select and date editors.
- CSV import/export.
- Column resizing.
- Custom cell renderer/editor examples.

### Nice to have
- Column reordering.
- Dark theme.
- Additional editor types.

### Not in MVP
- Formula engine.
- Multiple sheets.
- Collaboration.
- Backend persistence.
- WebSocket synchronization.
- Excel-compatible workbook import/export.

## Six-week implementation plan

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

## Portfolio deliverables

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

Do not make npm publishing a blocker for finishing the portfolio MVP.
