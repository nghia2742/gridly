# Add Zod validation and editor parsing

**ID:** GRID-016  
**Epic:** Editing  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-015

## Objective

Validate proposed cell values before committing.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Define column-level parsing and validation contract.
- [ ] Integrate Zod validation for supported editors.
- [ ] Display accessible validation errors.
- [ ] Keep core data engine independent from RHF and Zod UI details.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Invalid values are not committed.
- [ ] Valid values commit through the data boundary.
- [ ] Tests cover parsing, valid values and validation failures.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
