# Add accessibility and keyboard semantics

**ID:** GRID-024  
**Epic:** Quality  
**Priority:** P1  
**Type:** Quality  
**Dependencies:** GRID-014, GRID-015

## Objective

Improve accessible semantics and interaction feedback.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Use appropriate grid, row and gridcell semantics.
- [ ] Provide accessible names for headers and editors.
- [ ] Ensure visible focus and validation states.
- [ ] Verify keyboard navigation does not depend on pointer use.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Critical flows are keyboard accessible.
- [ ] Automated accessibility checks have no known critical violations.
- [ ] Known limitations are documented.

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
