# Make Grid a form when a column is editable

**ID:** GRID-040  
**Epic:** Library API  
**Priority:** P0  
**Type:** Feature  
**Dependencies:** GRID-036, GRID-037

## Objective

Make the product a Table Form by default: a developer declares `editable` on columns and `onSubmit` on `Grid`, and gets change tracking, cell errors, an error list, undo/redo, async checks and submit with no extra hook or wrapper. A grid with no editable column stays a read-only table that serves the TanStack features (sorting, filtering, pinning, resizing, ordering, selection, copy).

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/agents/public-api.md`, `docs/agents/react-ui.md`
- `docs/API.md` sections 3, 4, 18, 26, 27 and 30 to 35
- `docs/ARCHITECTURE.md` sections 4 and 6

Today `Grid` has two edit modes. Without `useGridForm` it uses the strict policy: one invalid value rejects a whole paste or fill, with only a short message. With `useGridForm` it keeps invalid values and shows them as cell errors. The second mode is the one the product is for, and the first is confusing (a horizontal fill silently does nothing when one target column rejects the value).

Decided with the owner:
- `editable` on a column stays the way to say which cells can be edited.
- The save and discard bar is on by default.
- Undo and redo stay.

## Scope

- [ ] `Grid` runs form mode itself when at least one column has `editable: true`: keep invalid values, track changed cells, run `validateAsync`, keep undo/redo.
- [ ] Add `onSubmit` to `Grid` with the same contract as `useGridForm` (changes in, `GridSubmitResult` out, server errors attached to cells).
- [ ] Render a default action bar: changed-cell count, Discard, Save and `GridErrorList`. Turn it off with `actions={false}`; replace it with `renderActions`.
- [ ] Keep `useGridForm` exported. A `form` prop accepts its result for a custom toolbar.
- [ ] A grid with no editable column has no form, no `onDataChange` and no fill, paste, cut or undo.
- [ ] Remove the strict edit policy from the main path; delete it if nothing else uses it.
- [ ] Decide what `data` means after a submit (server data; the consumer updates it) and keep controlled sorting, filters, widths, pinning, order, selection and active cell unchanged.
- [ ] Update the playground: remove the `form` switch, use `Grid` directly, keep a read-only option.
- [ ] Update `docs/API.md`, `docs/ARCHITECTURE.md` and `CLAUDE.md`.

## Decisions to make in the plan

- Whether `onDataChange` stays for a form grid (for example to mirror edits) or is removed.
- How `data` changes after a successful submit reset the form baseline.
- Whether the action bar sits above or below the grid, and its semantic class names (add them to `tests/themes-contract.test.ts` and `docs/API.md`).

## Out of scope

- New editors (select, date, checkbox).
- Playwright setup (GRID-026) and the form flow end-to-end test (GRID-038).
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.
- Do not use APIs from a different TanStack major version.

## Acceptance criteria

- [ ] `<Grid data columns getRowId onSubmit />` with an editable column works as a form with no other setup.
- [ ] Dragging a value across columns that reject it writes it and marks the invalid cells, with their messages.
- [ ] A grid with no editable column cannot be edited and needs no callbacks.
- [ ] `useGridForm` plus `form={form}` still works for a custom toolbar.
- [ ] Undo and redo work in form mode and compare with current data as today.
- [ ] `docs/API.md` lists the new props and the removed ones.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm --filter playground dev
```

## Deliverables

- Updated `Grid` and form modules in `packages/react`.
- Updated tests for editing, paste, fill, cut, undo and submit.
- Updated playground and docs.
- Pull request linked to this issue.
