# Integrate sorting and filtering

**ID:** GRID-019  
**Epic:** Table Features  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-010, GRID-011

## Objective

Add sorting and filtering using verified table APIs.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Add documented sorting and filtering controls or API props.
- [ ] Ensure virtualization uses the final row model.
- [ ] Preserve stable row identity across reorder/filter.
- [ ] Define focus/selection behavior when the active row is filtered out.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Sorting and filtering work with 10,000-row sample data.
- [ ] Virtualization reflects filtered/sorted rows.
- [ ] Focus and selection edge cases are tested.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
