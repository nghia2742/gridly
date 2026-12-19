# Build React Grid shell and TanStack adapter

**ID:** GRID-010  
**Epic:** React Grid  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-003, GRID-004

## Objective

Create the first public React Grid component using the verified table integration.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Define initial generic Grid props and typed column adapter.
- [ ] Render headers and rows in the playground.
- [ ] Keep Next.js imports out of packages/react.
- [ ] Export only intentional public entry points.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Playground imports Grid through package exports.
- [ ] Grid renders sample data.
- [ ] React package builds without Next.js dependencies.

## Verification

```bash
pnpm --filter @gridly/react test
pnpm --filter @gridly/react build
pnpm --filter playground build
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
