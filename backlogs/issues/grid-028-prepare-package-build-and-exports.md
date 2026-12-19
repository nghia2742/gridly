# Prepare package build and exports

**ID:** GRID-028  
**Epic:** Release Prep  
**Priority:** P1  
**Type:** Release  
**Dependencies:** GRID-021, GRID-022, GRID-023

## Objective

Build distributable packages with correct public exports and declarations.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Configure package exports and type declarations.
- [ ] Declare React and React DOM as peer dependencies where applicable.
- [ ] Ensure React is not bundled as a duplicate runtime.
- [ ] Document CSS entry point and supported module formats.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Package builds successfully.
- [ ] Type declarations resolve in a consumer TypeScript project.
- [ ] Package exports expose only intended public API.

## Verification

```bash
pnpm -r build
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
