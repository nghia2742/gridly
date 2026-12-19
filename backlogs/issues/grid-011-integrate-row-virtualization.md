# Integrate row virtualization

**ID:** GRID-011  
**Epic:** React Grid  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-010

## Objective

Render only visible rows plus overscan using TanStack Virtual.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Connect virtual range to the final displayed row model.
- [ ] Add configurable overscan with a sensible default.
- [ ] Keep row keys based on stable row IDs.
- [ ] Add a 10,000-row playground dataset.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] DOM contains visible rows plus overscan, not all 10,000 rows.
- [ ] Sorting/filtering updates the virtualized row model correctly.
- [ ] No duplicate or unstable row keys.

## Verification

```bash
pnpm --filter @gridly/react test
pnpm --filter playground build
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
