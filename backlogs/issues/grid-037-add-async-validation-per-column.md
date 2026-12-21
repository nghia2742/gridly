# Add async validation per column

**ID:** GRID-037  
**Epic:** Editing  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-036

## Objective

Let a column check values asynchronously, such as against a server, without a request per cell.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

A paste can change thousands of cells, so the validator receives the changed cells of its column as one batch.

## Scope

- [ ] Add `validateAsync(cells, { signal })` to the column definition; it returns one message or null per cell.
- [ ] Run it only for changed cells that pass synchronous validation.
- [ ] Abort the running check of a cell that changes, and ignore results for values that are no longer current.
- [ ] Expose and show the pending state of cells.
- [ ] Let submit wait for pending checks.
- [ ] Treat a failed check as an error that blocks the submit and is retried by the next submit.
- [ ] Document the contract in `docs/API.md`.

## Out of scope

- Async validation for a `Grid` without `useGridForm`.
- Caching results across cells.
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Pasting many cells into one column makes one call for that column.
- [ ] A late result for an old value is never shown.
- [ ] Submit waits for pending checks and is blocked by their errors.
- [ ] A validator that rejects or returns the wrong number of results produces a clear error and never lets the value through.
- [ ] Unmounting aborts running checks.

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
