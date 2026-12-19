# Add CSV import and export

**ID:** GRID-020  
**Epic:** Table Features  
**Priority:** P2  
**Type:** Feature  
**Dependencies:** GRID-008, GRID-018

## Objective

Add basic CSV import/export if MVP time permits.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Define supported CSV dialect and limitations.
- [ ] Implement import preview or clear error reporting.
- [ ] Export current displayed or source data with explicit semantics.
- [ ] Do not claim full Excel compatibility.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Supported CSV cases are documented and tested.
- [ ] Malformed input produces actionable feedback.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
