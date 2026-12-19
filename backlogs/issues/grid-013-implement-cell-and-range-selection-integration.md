# Implement cell and range selection integration

**ID:** GRID-013  
**Epic:** Interaction  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-009, GRID-012

## Objective

Integrate selection with focus and the verified table library.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Use built-in V9 selection where sufficient.
- [ ] Implement missing range behavior only.
- [ ] Support selecting a cell and extending a range with keyboard.
- [ ] Define behavior when sorting/filtering changes visible order.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Selection and focus remain distinct.
- [ ] Selection state has one authoritative owner.
- [ ] Core selection flows are tested.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
