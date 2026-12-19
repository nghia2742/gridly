# Implement selection range calculations

**ID:** GRID-009  
**Epic:** Core  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-004

## Objective

Implement framework-independent selection range helpers if the verified table library does not fully meet Gridly requirements.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] First document which selection behavior is supplied by TanStack Table V9.
- [ ] Implement only missing range calculations.
- [ ] Represent ranges using stable row and column IDs.
- [ ] Add tests for range expansion and boundary cases.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] No duplicate selection owner is introduced.
- [ ] Selection survives row reordering when identities remain valid.
- [ ] Core tests cover range calculations.

## Verification

```bash
pnpm --filter @gridly/core test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
