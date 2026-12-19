# Implement clipboard copy and cut interactions

**ID:** GRID-017  
**Epic:** Clipboard  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-008, GRID-013

## Objective

Connect core TSV utilities to browser clipboard interactions.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Copy selected cell/range as TSV.
- [ ] Implement cut semantics through a transaction.
- [ ] Handle clipboard permission failures gracefully.
- [ ] Keep browser API access out of module initialization.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Copy/cut operate on current selection.
- [ ] Clipboard failure has a graceful fallback or clear error.
- [ ] Browser interaction tests cover supported flows.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
