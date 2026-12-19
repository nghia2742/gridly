# Add core unit and React integration coverage

**ID:** GRID-025  
**Epic:** Quality  
**Priority:** P0  
**Type:** Test  
**Dependencies:** GRID-005, GRID-007, GRID-008, GRID-015, GRID-018

## Objective

Establish regression coverage for core logic and editing flows.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Test data updates, transactions, history and clipboard utilities.
- [ ] Test edit/commit/cancel and validation.
- [ ] Test selection and navigation edge cases.
- [ ] Add tests for deletion of focused row and sorting during edit.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Critical core modules have meaningful unit coverage.
- [ ] Critical React flows have integration tests.
- [ ] Test commands run in CI.

## Verification

```bash
pnpm test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
