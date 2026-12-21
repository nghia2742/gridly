# Track changed cells with useGridForm

**ID:** GRID-032  
**Epic:** Library API  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-006, GRID-007, GRID-023

## Objective

Give consumers a hook that holds the draft data and reports which cells differ from the original data.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

The hook takes the consumer's place as owner of `data`; `Grid` still keeps no writable copy. Changes are derived by comparing the draft with a baseline, so undo back to the original value clears the change by itself.

## Scope

- [ ] Add a pure comparison to `@gridly/core` that returns the changed cells between two row sets by stable row and column ID.
- [ ] Skip rows whose object reference did not change.
- [ ] Add `useGridForm({ initialData, columns, getRowId })` to `@gridly/react`, returning `gridProps`, `changes`, `isDirty` and `reset(nextData?)`.
- [ ] Require `getRowId` in the hook, so row identity does not depend on object references.
- [ ] Ignore later `initialData` values until `reset(nextData)` is called, and document it.
- [ ] Document the hook in `docs/API.md`.

## Out of scope

- Adding or deleting rows.
- Keeping a draft across page reloads.
- Errors and submit (GRID-033, GRID-036).
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Editing, pasting, filling and cutting cells each update `changes` with row ID, column ID, previous and next value.
- [ ] Undoing or retyping the original value removes the cell from `changes`.
- [ ] Sorting and filtering do not change `changes`.
- [ ] `reset()` restores the original data; `reset(nextData)` starts from a new baseline.
- [ ] `Grid` without the hook behaves as before.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
