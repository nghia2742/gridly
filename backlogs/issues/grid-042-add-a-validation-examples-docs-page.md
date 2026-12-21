# Add a validation examples docs page

**ID:** GRID-042  
**Epic:** Editing  
**Priority:** P2  
**Type:** Docs  
**Dependencies:** GRID-037, GRID-040

## Objective

Show every kind of validation Gridly supports as a small live example on one documentation page, `/docs/validation`, so a reader sees each rule fire on its own instead of mixed into one large demo.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/agents/react-ui.md`
- `docs/API.md` sections on column validation, forms and `validateAsync`
- `CLAUDE.md` (Edits and data flow)

Today the "Editing & validation" page lists the validation order in prose and one code sample. The live demos (`DirectoryGridDemo`, `FormDemo`) use `validate` inside a large grid. The editor defaults, Zod `schema`, empty number cells, custom editor rejection and server errors have no runnable example.

## Scope

- [ ] Add `/docs/validation` ("Validation examples") to the Cells group, after "Editing & validation".
- [ ] One live example per kind: editor defaults, `validate`, Zod `schema`, precedence of `validate` over `schema`, a custom editor, paste/cut/fill keeping invalid values, `validateAsync`, server errors from `onSubmit`.
- [ ] Each example shows a small grid, what to try, the form's current errors with their source, and the column code it runs.
- [ ] State that `validate` sees one value only, so rules across fields are not supported.
- [ ] Link the new page from the editing, forms and bulk-edit pages.

## Out of scope

- Public API changes; new column options such as hints or required markers.
- Do not add unrelated features.
- Do not introduce a new dependency.

## Acceptance criteria

- [ ] The page is in the navigation, outline and search.
- [ ] Every example's code is the configuration its grid runs.
- [ ] A test triggers each example's error and checks the message, `aria-invalid` and the error source.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
```

## Deliverables

- The new page and its demo components.
- Tests.
- Pull request linked to this issue.
