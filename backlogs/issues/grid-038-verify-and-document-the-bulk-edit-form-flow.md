# Verify and document the bulk-edit form flow

**ID:** GRID-038  
**Epic:** Quality  
**Priority:** P0  
**Type:** Test  
**Dependencies:** GRID-026, GRID-035, GRID-036, GRID-037

## Objective

Prove the Phase 2 exit criteria in a real browser and show developers how to build the flow.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

Phase 2 exit criteria: a user can paste a block containing errors, find and fix them, and submit all changes once.

The browser test setup comes from GRID-026.

## Scope

- [ ] Add a bulk-edit form example to the playground, using packages as a consumer does.
- [ ] Add a docs page that builds the same example step by step.
- [ ] Add an end-to-end test: paste a block with errors, go to each error, fix it and submit.
- [ ] Cover an error in a filtered-out row, undo after a paste, and a server error.
- [ ] Measure a 5,000-cell paste in a 10,000-row grid and record the result and test conditions.
- [ ] Mark finished Phase 2 items in `docs/ROADMAP.md`.

## Out of scope

- The full performance report (GRID-027).
- Select, date and checkbox editors (Phase 3).
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] The end-to-end test passes the Phase 2 exit criteria using only the keyboard.
- [ ] The playground example and the docs page use only public exports.
- [ ] The paste measurement is documented; a noticeable freeze gets its own follow-up issue.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
