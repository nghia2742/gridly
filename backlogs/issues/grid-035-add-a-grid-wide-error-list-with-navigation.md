# Add a grid-wide error list with navigation

**ID:** GRID-035  
**Epic:** React Grid  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-034

## Objective

List every error in the form and take the user to the cell, also when its row is filtered out.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

Filters belong to the consumer or to `Grid`, so they may only be changed through the existing `columnFilters` state and `onColumnFiltersChange`.

## Scope

- [ ] Add a `GridErrorList` component showing the total and each error with its row, column and message.
- [ ] Order errors by the original row order, then by column; limit the rendered items for large lists and still show the total.
- [ ] Add a way for the list to ask `Grid` to go to a cell: scroll to it, make it active and focus it.
- [ ] Clear the column filters first when they hide the row.
- [ ] Document the component and the navigation in `docs/API.md`.

## Out of scope

- A filter that shows only rows with errors.
- Undoing the cleared filters automatically.
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Choosing an error focuses its cell, including rows outside the rendered window.
- [ ] Choosing an error in a filtered-out row clears the filters and then focuses the cell.
- [ ] If a controlled consumer keeps its filters, nothing breaks and focus does not move.
- [ ] Fixing a value removes its entry; the total includes errors in hidden rows.
- [ ] The list works with the keyboard alone.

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
