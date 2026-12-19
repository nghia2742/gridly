# Gridly — Agent Instructions

## 1. Product direction

Gridly is a reusable, extensible React data-grid library with a Next.js playground.

The initial goal is a portfolio-quality MVP that can later be published to npm. Build library-ready boundaries from the beginning, but do not implement speculative enterprise features.

### MVP scope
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

### Explicitly out of scope
- Formula engine.
- Multiple sheets/workbooks.
- Real-time collaboration.
- Server persistence or database integration.
- WebSocket synchronization.
- Excel file fidelity.
- Enterprise permissions and audit logs.

## 2. Repository architecture

Use a pnpm workspace monorepo.

```text
apps/
  playground/          # Next.js demo and consumer of the library
packages/
  core/                # Framework-independent grid logic
  react/               # React components, hooks and adapters
  themes/               # Optional default theme/styles
docs/
  TECH_STACK.md
  ARCHITECTURE.md
  ROADMAP.md
  API.md
```

Rules:
- `apps/playground` consumes packages through workspace dependencies.
- Packages must never import from the playground.
- `packages/core` must not depend on React or Next.js.
- `packages/react` must not depend on Next.js.
- Keep package boundaries real: do not use path aliases that bypass package exports.
- Do not split code into packages without a clear ownership boundary.

The initial release may publish only `@gridly/react`, with core and default styles bundled or exposed as internal package dependencies. Publish separate packages only when there is a concrete consumer need.

## 3. Technology rules

- TypeScript strict mode.
- React-compatible library package; React and React DOM are peer dependencies where applicable.
- Next.js App Router only in the playground.
- TanStack Table V9 only if its stable release and APIs are verified against official documentation at implementation time.
- TanStack Virtual for row virtualization, after verifying compatible versions and APIs.
- React Hook Form for the active cell editor/session only; never create a form instance for every cell or register all 10,000 rows.
- Zod for runtime validation.
- Choose one owner for each state domain. Do not add Zustand and TanStack Store together by default.
- Tailwind CSS may be used in the playground. The published library must not require consumers to use Tailwind.
- Default library styling must be opt-in or clearly documented, customizable, and isolated.
- Vitest, React Testing Library, and Playwright for tests.
- pnpm, ESLint, Prettier, and GitHub Actions.

Do not guess APIs from a different TanStack major version. Before implementing TanStack integration:
1. Verify the current official documentation.
2. Verify package versions and peer dependencies.
3. Record the selected versions in `docs/TECH_STACK.md`.
4. Add a small integration spike before building the full grid.

## 4. State ownership

Keep these concepts distinct:
- Source data: owned by the Gridly data layer or controlled by the consumer.
- Table model: owned by the selected TanStack Table integration.
- Selection: use the table library's supported selection feature if it meets requirements; otherwise use a Gridly selection module.
- Focus / active cell: Gridly interaction layer.
- Editing session: React integration, with RHF limited to the active editor.
- History: Gridly transaction/history layer.
- Virtualization: TanStack Virtual integration.

Do not maintain two writable copies of the same state. If a consumer controls a state value, Gridly must treat the consumer's value as authoritative.

## 5. Data and identity rules

- Every row must have a stable row ID supplied by `getRowId` or a documented default.
- Every column must have a stable column ID.
- Identify a cell by `{ rowId, columnId }`, not by a persistent row index.
- Sorting and filtering may change visual row positions; they must not change row identity.
- All source-data mutations must pass through a documented update/transaction boundary.
- Support batched updates. A multi-cell paste should be one history transaction.
- Avoid mutating consumer-owned input data.

## 6. React and rendering rules

- Render only visible rows plus a configurable overscan range.
- Do not render 10,000 DOM rows.
- Keep cell components small and avoid broad subscriptions that rerender the entire grid for one cell edit.
- Use stable callbacks and memoization only where profiling shows value.
- Do not access `window`, `document`, or other browser globals during module initialization.
- Browser-only behavior must be guarded and initialized after mount or in an interaction handler.
- Verify SSR and hydration behavior in the Next.js playground.
- Support custom cell renderers and editors through documented extension points.

## 7. Editing and validation

- Separate focus, selection, and editing state.
- Support commit and cancel behavior.
- Define when Enter, Escape, Tab, and blur commit or cancel.
- Validate the proposed value before committing it.
- Keep parsing, validation, and formatting responsibilities explicit.
- Handle IME composition, including Vietnamese input. Do not commit or navigate while an IME composition is active.
- Do not couple the core data engine to React Hook Form.

## 8. Clipboard and keyboard

- Start with TSV serialization and parsing.
- Define behavior for quoted values, tabs, newlines, empty cells, and trailing newlines.
- Paste multiple cells as one transaction.
- Document behavior when pasted data exceeds the current row or column bounds.
- Do not assume browser clipboard permissions; provide a graceful fallback and test supported browsers.
- Prevent grid shortcuts from interfering with normal text editing or IME composition.

## 9. Public API and compatibility

- Export only intentional public APIs from package entry points.
- Keep internal stores, implementation classes, and unstable helpers private.
- Use TypeScript generics for row data and typed column definitions.
- Support controlled and uncontrolled modes only where the behavior can be made predictable and documented.
- Provide callbacks for committed changes and relevant interaction state.
- Avoid breaking changes in patch/minor releases.
- Document breaking changes and migration steps for major releases.
- Do not expose TanStack-specific types as the only public API unless the project deliberately commits to that dependency as part of its contract.

## 10. Styling and accessibility

- Do not require Tailwind or shadcn/ui in consumer projects.
- Provide semantic class names and CSS variables/design tokens.
- Allow consumers to provide class names, styles, renderers, and theme overrides.
- Use appropriate grid/row/gridcell semantics and keyboard focus behavior.
- Provide accessible names and visible focus indicators.
- Test keyboard navigation with assistive-technology-friendly semantics.

## 11. Testing requirements

Unit tests:
- Data updates and stable row identity.
- Transactions and undo/redo.
- Selection ranges and navigation.
- Clipboard parse/serialize.
- Validation and editor value parsing.

Integration tests:
- Cell editing lifecycle.
- Sorting/filtering with focus and selection.
- Virtualized rendering.
- Custom renderers and editors.
- Controlled/uncontrolled state behavior.

E2E tests:
- Keyboard navigation.
- Copy/paste and multi-cell paste.
- IME composition scenarios where automation permits.
- Validation errors.
- Undo/redo.
- Consumer-style import in the playground.

## 12. Dependency and release rules

- Do not add a dependency without explaining the problem it solves.
- Pin and verify compatible versions; do not blindly use `latest`.
- React and React DOM must not be bundled as duplicate runtime copies.
- Generate TypeScript declaration files.
- Configure package `exports`, `types`, and supported module formats.
- Test the packed artifact in a clean consumer fixture before publishing.
- Use semantic versioning and maintain a changelog.
- Never publish from a local development branch or without a successful CI build.

## 13. Definition of done

A feature is complete only when:
- Its behavior is documented.
- Its public API is typed and intentional.
- Relevant unit/integration tests pass.
- Keyboard and accessibility behavior are considered.
- It works in the playground as a package consumer.
- It does not introduce avoidable performance regressions.
