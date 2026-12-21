# Consolidate edit validation into one module

**ID:** GRID-031  
**Epic:** Editing  
**Priority:** P0  
**Type:** Quality  
**Dependencies:** None

## Objective

Validate every kind of edit through one shared module, without changing behavior, so Phase 2 can change the rules in one place.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

Validation is repeated in `validateEditorValue` (`packages/react/src/components/Grid.tsx`), `clipboard/clipboard.ts` (cut), `clipboard/paste.ts` and `fill/fillCells.ts`. All of them already share `cellKind` and `defaultColumnValidate`.

## Scope

- [ ] Add one internal function that parses and validates a proposed cell value and returns the parsed value or an error message.
- [ ] Use it for the built-in editor, custom editors, cut, paste and fill.
- [ ] Keep the precedence `validate`, then `schema`, then the default for the editor kind.
- [ ] Keep the per-value cache that fill uses for long ranges.

## Out of scope

- Any change to messages, the all-or-nothing policy or the public API.
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Cut, paste, fill, built-in editors and custom editors behave as before; existing tests pass without changed expectations.
- [ ] No caller resolves `validate` or `schema` on its own any more.
- [ ] The new module has unit tests for each precedence level and both editor kinds.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
```

## Deliverables

- Implementation in the correct workspace package.
- Tests covering the acceptance criteria.
- Updated documentation if behavior or public API changes.
- Pull request linked to this issue.
