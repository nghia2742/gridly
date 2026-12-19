# Implement active-cell focus management

**ID:** GRID-012  
**Epic:** Interaction  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-010

## Objective

Implement active cell and focus behavior independently from selection.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Track active cell by rowId and columnId.
- [ ] Move focus using visible row/column positions while preserving identity.
- [ ] Handle focus when rows are sorted, filtered or removed.
- [ ] Add accessible focus indicators.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Focus is not conflated with selection or editing.
- [ ] Focus behavior is covered by integration tests.
- [ ] Stable identity is used instead of persistent row index.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
