# Implement core data update operations

**ID:** GRID-005  
**Epic:** Core  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-004

## Objective

Implement immutable single-cell and row-level data update operations.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Implement updateCell using stable row and column IDs.
- [ ] Do not mutate consumer-owned input data.
- [ ] Define behavior for missing row IDs and unknown columns.
- [ ] Add unit tests for successful and rejected updates.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Updates return predictable results without mutating input.
- [ ] Missing identifiers are handled explicitly.
- [ ] Unit tests cover normal and edge cases.

## Verification

```bash
pnpm --filter @gridly/core test
pnpm --filter @gridly/core typecheck
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
