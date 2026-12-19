# Add Playwright end-to-end scenarios

**ID:** GRID-026  
**Epic:** Quality  
**Priority:** P1  
**Type:** Test  
**Dependencies:** GRID-014, GRID-018, GRID-019, GRID-024

## Objective

Verify real browser interaction flows.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Test keyboard navigation and editing.
- [ ] Test copy/paste and multi-cell paste where browser permissions allow.
- [ ] Test undo/redo, sorting and filtering.
- [ ] Test consumer playground route.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Critical user journeys pass in CI or documented local workflow.
- [ ] Browser-specific clipboard limitations are recorded.

## Verification

```bash
pnpm exec playwright test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
