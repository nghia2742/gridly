# Configure TypeScript, linting, formatting and CI

**ID:** GRID-002  
**Epic:** Foundation  
**Priority:** P0  
**Type:** Setup  
**Dependencies:** GRID-001

## Objective

Set consistent quality gates for all workspace packages.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Enable TypeScript strict mode.
- [ ] Configure ESLint and Prettier.
- [ ] Add GitHub Actions for install, lint, typecheck, test and build.
- [ ] Cache pnpm dependencies where appropriate.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] CI runs on pull requests.
- [ ] A failing typecheck or test fails CI.
- [ ] Commands are documented in the root README.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
