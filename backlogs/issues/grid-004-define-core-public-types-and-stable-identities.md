# Define core public types and stable identities

**ID:** GRID-004  
**Epic:** Core  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-001

## Objective

Define framework-independent types for rows, columns, cells and stable identifiers.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Define CellAddress using rowId and columnId.
- [ ] Define typed row and column metadata needed by the core.
- [ ] Define stable row ID contract and validation behavior.
- [ ] Keep core types independent of React and Next.js.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Types compile under strict TypeScript.
- [ ] Cell identity does not rely on visible row index.
- [ ] Unit tests cover identity helpers.

## Verification

```bash
pnpm --filter @gridly/core test
pnpm --filter @gridly/core typecheck
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
