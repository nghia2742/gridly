# Implement TSV clipboard parser and serializer

**ID:** GRID-008  
**Epic:** Core  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-004

## Objective

Implement framework-independent TSV parsing and serialization.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Handle tabs, newlines, empty cells and trailing newline behavior.
- [ ] Define and test quoted-field behavior if supported.
- [ ] Serialize rectangular cell data to TSV.
- [ ] Document parser limitations.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Round-trip tests cover supported TSV cases.
- [ ] Parser behavior for malformed input is deterministic.
- [ ] No browser clipboard APIs are used in core.

## Verification

```bash
pnpm --filter @gridly/core test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
