# Product direction

Gridly is a reusable, extensible React data-grid library with a Next.js playground.

The initial goal is a portfolio-quality MVP that can later be published to npm. Build library-ready boundaries from the beginning, but do not implement speculative enterprise features.

## MVP scope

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

## Explicitly out of scope

- Formula engine.
- Multiple sheets/workbooks.
- Real-time collaboration.
- Server persistence or database integration.
- WebSocket synchronization.
- Excel file fidelity.
- Enterprise permissions and audit logs.
