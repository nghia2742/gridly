# Submit all changes once

**ID:** GRID-036  
**Epic:** Library API  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-033

## Objective

Send every change in one call, and only when no changed cell has an error.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

Cells in rows hidden by a filter count like any other cell.

## Scope

- [ ] Add `onSubmit` to `useGridForm`, called with the changed cells and the resulting rows, and expose `submit` and the submitting state.
- [ ] Block the submit while there are errors, including errors in hidden rows, and report that it was blocked.
- [ ] Ignore a second submit while one is running.
- [ ] On success, make the submitted data the new baseline; edits made while waiting stay changes.
- [ ] Let `onSubmit` return cell errors from the server. Tie each one to the value it was reported for, so it goes away when the value changes.
- [ ] Keep the draft and report the failure when `onSubmit` rejects.
- [ ] Document the submit flow in `docs/API.md`.

## Out of scope

- Partial success: if the server returns any cell error, the whole draft stays unsaved.
- Sending requests or storing data; that is the consumer's job.
- Async validation (GRID-037).
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] `onSubmit` runs once per submit and never receives a value that failed validation.
- [ ] An error in a filtered-out row blocks the submit.
- [ ] After success `isDirty` is false, unless a cell was edited while waiting.
- [ ] Server errors show up like validation errors and disappear when the value changes.
- [ ] A rejected `onSubmit` loses no edits and can be retried.
- [ ] Submitting without changes does not call `onSubmit`.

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
