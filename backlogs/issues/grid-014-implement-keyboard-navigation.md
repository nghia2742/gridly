# Implement keyboard navigation

**ID:** GRID-014  
**Epic:** Interaction  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-012, GRID-013

## Objective

Implement keyboard navigation for the grid.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Support Arrow keys, Enter, Escape, Tab and Shift+Tab.
- [ ] Do not intercept keys while an IME composition is active.
- [ ] Do not hijack normal text input inside an editor.
- [ ] Define behavior at first and last row/column.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Keyboard behavior matches documented interaction rules.
- [ ] IME composition does not trigger accidental navigation or commit.
- [ ] E2E tests cover main navigation paths.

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
