# Keep invalid values as cell errors in form mode

**ID:** GRID-033  
**Epic:** Editing  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-031, GRID-032

## Objective

In form mode, write invalid values to the draft and report them as cell errors instead of rejecting the whole operation.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/TECH_STACK.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md` (Phase 2)
- `docs/API.md` when changing public API

Today one invalid value rejects the whole paste, fill or cut. That stays the default for a `Grid` used without `useGridForm`.

The draft can temporarily hold values that do not match `TData`, such as "abc" in a number column. Only validated data may reach `onSubmit` (GRID-036).

## Scope

- [ ] Add an opt-in `Grid` prop for the policy, set by `useGridForm`; the default rejects as today.
- [ ] Keep skipping read-only columns, and keep each operation one undo step.
- [ ] Derive synchronous errors from the current values of changed cells, and expose them as `errors` on the hook.
- [ ] Infer the kind of a column without `editor` from the original value, so a pasted "abc" does not turn a number cell into valid text.
- [ ] Let the built-in number editor show and correct an invalid raw value; `type="number"` renders it empty.
- [ ] In form mode, save the value when the built-in editor loses focus, so pressing a submit button does not drop it. Enter on an invalid value keeps the editor open as today.
- [ ] Document the policy in `docs/API.md`.

## Out of scope

- Errors in cells the user did not change.
- Validation across columns.
- Saving an unfinished custom editor; it still has to call `commit` itself.
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] Pasting a block with some invalid values writes the whole block as one undo step and reports one error per invalid cell.
- [ ] An invalid value in a number column without `editor` stays an error.
- [ ] Opening the editor on an invalid number shows the raw text.
- [ ] Errors stay on the same row and column IDs through sorting and filtering, and follow undo and redo.
- [ ] Leaving the built-in editor saves the value in form mode, and still cancels outside it. Escape cancels in both.
- [ ] Without form mode, paste, fill and cut still reject everything on one invalid value.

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
