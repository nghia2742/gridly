# Create pnpm workspace monorepo

**ID:** GRID-001  
**Epic:** Foundation  
**Priority:** P0  
**Type:** Setup  
**Dependencies:** None

## Objective

Create the repository workspace layout for the Gridly library and playground.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/API.md` when changing public API

## Scope

- [ ] Create pnpm-workspace.yaml and root package scripts.
- [ ] Create apps/playground and packages/core, packages/react, packages/themes.
- [ ] Configure shared TypeScript settings and package boundaries.
- [ ] Ensure packages do not import from the playground.

## Out of scope

- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] pnpm install completes successfully.
- [ ] Workspace packages are discoverable by pnpm.
- [ ] Root typecheck/lint/build scripts are documented and runnable.

## Verification

```bash
pnpm install
pnpm -r typecheck
pnpm -r build
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
