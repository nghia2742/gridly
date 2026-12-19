# Profile and document 10,000-row performance

**ID:** GRID-027  
**Epic:** Performance  
**Priority:** P1  
**Type:** Performance  
**Dependencies:** GRID-011, GRID-019

## Objective

Measure rendering and data-operation performance on a reproducible dataset.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Record browser, device, dataset and feature configuration.
- [ ] Measure initial render and representative interactions.
- [ ] Profile rerenders and sorting/filtering separately.
- [ ] Document findings and avoid unsupported FPS claims.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Only visible rows plus overscan are mounted.
- [ ] Performance report includes reproducible conditions.
- [ ] Any identified severe bottlenecks have follow-up issues.

## Verification

```bash
Manual benchmark documented in docs/performance.md
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
