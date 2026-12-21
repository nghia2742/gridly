# Show changed and invalid cells in the grid

**ID:** GRID-034  
**Epic:** React Grid  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-021, GRID-024, GRID-033

## Objective

Make changed cells and cells with errors visible and available to assistive technology.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

Every `--gridly-*` token needs a default in `packages/themes/src/styles.css` and an entry in `docs/API.md`; `tests/themes-contract.test.ts` checks both and a list of semantic classes.

## Scope

- [ ] Pass changed cells and cell errors to `Grid` through documented props, set by `useGridForm`.
- [ ] Add semantic classes and theme tokens for changed and invalid cells.
- [ ] Set `aria-invalid` on invalid cells and link the message to the cell.
- [ ] Show the message for the active cell without changing the row height.

## Out of scope

- The shadcn-based default theme (Phase 3).
- The grid-wide error list (GRID-035).
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Changed and invalid cells are distinguishable without relying on color alone, also when selected, active or pinned.
- [ ] A screen reader can read the error of the focused cell.
- [ ] The markers stay on the right cells through sorting, filtering and virtualized scrolling.
- [ ] `tests/themes-contract.test.ts` covers the new tokens and classes.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
