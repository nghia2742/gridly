# Implement undo and redo history

**ID:** GRID-007  
**Epic:** Core  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-006

## Objective

Implement transaction-based undo and redo.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Record previous and next values for committed changes.
- [ ] Implement undo and redo stacks.
- [ ] Define behavior when a new transaction occurs after undo.
- [ ] Add tests for single-cell and batch transaction history.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Undo restores previous values.
- [ ] Redo reapplies the transaction.
- [ ] One multi-cell paste transaction can be undone in one action.

## Verification

```bash
pnpm --filter @gridly/core test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
