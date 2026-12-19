# Implement multi-cell paste

**ID:** GRID-018  
**Epic:** Clipboard  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-006, GRID-008, GRID-013, GRID-016

## Objective

Paste TSV data into the grid as a single transaction.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Map pasted matrix to target cells.
- [ ] Define behavior when pasted data exceeds available rows or columns.
- [ ] Validate pasted values before commit.
- [ ] Record the whole paste as one history transaction.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Multi-cell paste updates intended cells.
- [ ] Invalid values follow documented all-or-partial commit policy.
- [ ] One undo reverses the entire paste.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
