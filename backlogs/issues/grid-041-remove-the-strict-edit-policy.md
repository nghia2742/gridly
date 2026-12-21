# Remove the strict edit policy

**ID:** GRID-041  
**Epic:** Editing  
**Priority:** P1  
**Type:** Quality  
**Dependencies:** GRID-040

## Objective

Leave one way to treat invalid values in paste, fill and cut: keep them and mark the cells as errors. Delete the strict policy that GRID-040 made unreachable from the public `Grid`.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/agents/react-ui.md`
- `docs/API.md` sections 20, 21, 28, 31 and 36
- `CLAUDE.md` (Edits and data flow)

After GRID-040 the public `Grid` is a read-only table or a form. Only `GridCore`, which is internal, can still run without a form binding, and then it uses `STRICT_POLICY` (`packages/react/src/editing/cellValue.ts`): one invalid value rejects a whole paste, fill or cut. About 12 engine test files under `packages/react/src/components/` (`Grid.*.test.tsx` that pass `onDataChange`) exercise that path. In production the strict branches are dead code.

## Scope

- [ ] Move the engine tests that rely on `onDataChange` without a form to form mode (the `showForm` helper in `packages/react/src/testing/formGrid.ts`), or delete the ones that only assert strict rejection.
- [ ] Remove `STRICT_POLICY` and the `keepInvalid: false` branches in `paste.ts`, `fillCells.ts`, `clipboard.ts` and `GridCore.tsx`; `EditPolicy` becomes the form policy only.
- [ ] Make `GridCore` require a form binding to edit, or drop `onDataChange` from it.
- [ ] Remove the sentences about rejecting a whole operation from `docs/API.md` (sections 20, 21, 28, and the note under section 3) and from `CLAUDE.md`.
- [ ] Keep every test that covers a behavior still reachable: read-only skipping, empty-target errors, undo and redo.

## Out of scope

- New features, or changes to the form's own behavior (sections 30 to 36).
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.

## Acceptance criteria

- [ ] `STRICT_POLICY` and `keepInvalid: false` no longer exist in `packages/react/src`.
- [ ] No test lost coverage of a reachable behavior; list the tests deleted and why in the pull request.
- [ ] `docs/API.md` and `CLAUDE.md` no longer describe whole-operation rejection.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Deliverables

- Simplified paste, fill, cut and `GridCore` code.
- Migrated tests.
- Updated docs.
- Pull request linked to this issue.
