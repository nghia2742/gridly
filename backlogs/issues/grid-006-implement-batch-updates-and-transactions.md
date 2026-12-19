# Implement batch updates and transactions

**ID:** GRID-006  
**Epic:** Core  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-005

## Objective

Add atomic batch update support for multi-cell operations.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Define transaction and cell-change types.
- [ ] Implement batch update with validation of target cells.
- [ ] Ensure one batch operation can be represented as one history unit.
- [ ] Add tests for empty, valid and partially invalid batches.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Batch updates produce deterministic output.
- [ ] Input data is not mutated.
- [ ] A batch can be treated as one undoable transaction.

## Verification

```bash
pnpm --filter @gridly/core test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
