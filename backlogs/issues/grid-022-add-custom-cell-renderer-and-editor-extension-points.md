# Add custom cell renderer and editor extension points

**ID:** GRID-022  
**Epic:** Library API  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-015, GRID-021

## Objective

Expose typed extension points for custom cells and editors.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Define typed renderer/editor contracts.
- [ ] Provide a custom status editor example in playground.
- [ ] Avoid exposing internal stores or private implementation classes.
- [ ] Document editor value and validation lifecycle.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Consumer can provide a custom renderer and editor.
- [ ] Types infer row data correctly.
- [ ] Example compiles in playground.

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
