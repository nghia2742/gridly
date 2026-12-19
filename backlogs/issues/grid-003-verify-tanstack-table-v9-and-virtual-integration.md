# Verify TanStack Table V9 and Virtual integration

**ID:** GRID-003  
**Epic:** Foundation  
**Priority:** P0  
**Type:** Research  
**Dependencies:** GRID-001

## Objective

Verify official APIs and compatibility before committing the integration.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Check official stable TanStack Table V9 documentation and React adapter.
- [ ] Check TanStack Virtual React adapter documentation.
- [ ] Verify React peer dependencies and package versions.
- [ ] Record exact selected versions and links in docs/TECH_STACK.md.
- [ ] Build a minimal proof-of-concept for row model and virtualization.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] No V8 API is used in the V9 proof-of-concept.
- [ ] Exact package versions and compatibility notes are recorded.
- [ ] Proof-of-concept builds and renders.

## Verification

```bash
pnpm typecheck
pnpm build
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
