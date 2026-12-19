# Add customizable styling and theme tokens

**ID:** GRID-021  
**Epic:** Library API  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-010

## Objective

Provide library styling that does not require Tailwind.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Define semantic class names.
- [ ] Define CSS variables for colors, spacing, borders and focus states.
- [ ] Provide optional default stylesheet.
- [ ] Document class and theme customization.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Consumer can use Grid without Tailwind.
- [ ] Default styles can be overridden.
- [ ] Playground demonstrates theme customization.

## Verification

```bash
pnpm --filter @gridly/react build
pnpm --filter playground build
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
