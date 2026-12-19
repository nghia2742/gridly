# Test packed package in clean consumer fixture

**ID:** GRID-029  
**Epic:** Release Prep  
**Priority:** P1  
**Type:** Release  
**Dependencies:** GRID-028

## Objective

Verify the package works outside the monorepo.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Pack the package into a tarball.
- [ ] Install tarball into a clean fixture app.
- [ ] Test basic render, TypeScript compilation and stylesheet import.
- [ ] Test server-side import/render behavior where supported.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Consumer fixture does not rely on workspace aliases.
- [ ] Package imports and types resolve correctly.
- [ ] SSR/import constraints are documented.

## Verification

```bash
pnpm pack
Consumer fixture build and test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
