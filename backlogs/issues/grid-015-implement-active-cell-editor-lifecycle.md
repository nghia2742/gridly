# Implement active-cell editor lifecycle

**ID:** GRID-015  
**Epic:** Editing  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-005, GRID-010, GRID-012

## Objective

Add cell edit, commit and cancel behavior.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Mount an editor only for the active editing cell.
- [ ] Use React Hook Form only for the active editor session.
- [ ] Implement initial text and number editors.
- [ ] Define Enter, Escape, Tab and blur behavior.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Editing is separate from focus and selection.
- [ ] No form instance is created for every cell.
- [ ] Commit and cancel flows are integration-tested.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
