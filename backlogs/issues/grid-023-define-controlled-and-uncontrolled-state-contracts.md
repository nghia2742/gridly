# Define controlled and uncontrolled state contracts

**ID:** GRID-023  
**Epic:** Library API  
**Priority:** P1  
**Type:** Feature  
**Dependencies:** GRID-010, GRID-012, GRID-013

## Objective

Document and implement predictable ownership for externally controlled state.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Choose the initial state domains that need controlled support.
- [ ] Define value and onChange pairs and uncontrolled defaults.
- [ ] Specify consumer update/rejection behavior.
- [ ] Add tests for controlled and uncontrolled flows.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] No state domain has ambiguous dual ownership.
- [ ] Controlled values remain consumer-authoritative.
- [ ] Integration tests cover both modes.

## Verification

```bash
pnpm --filter @gridly/react test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
