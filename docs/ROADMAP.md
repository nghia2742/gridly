# Gridly — Roadmap

## Product target

Help React developers who use shadcn/ui turn a data table into a form: edit, paste from Excel, validate per column and submit thousands of rows without writing the glue code themselves.

The goal, success measures, product decisions and non-goals are in `docs/agents/product.md`. Gridly does not expand into a spreadsheet or workbook product.

## Done

Release by release in [`CHANGELOG.md`](../CHANGELOG.md); behavior in [`API.md`](API.md).

| Phase | What | API.md sections |
|---|---|---|
| 1. Solid foundation | Keyboard navigation, undo/redo, drag to fill, real-browser tests | 17, 27, 28 |
| 2. Table as a form | Changed cells, error list, async validation, one submit | 30 to 36 |
| 3. Into users' hands | Theme and `shadcn.css`, ten cell types, npm packages, docs | 24, 37, 38, 42 |
| 0.3.0 | Rows, toolbar, menus, filters, find, row selection, totals, pages, server rows, drafts | 41 to 53 |
| 0.4.0 | 1,000,000 rows on Gridly's own engine, smaller packages, duplicate checks across rows, CSV by column name | 14, 23, 54 |

## Open

- Phase 3 exit criterion: a developer new to Gridly builds a bulk-edit table from the published docs in under 30 minutes. Not measured yet.
- Further work is prioritized by user feedback. It needs a backlog issue first (`backlogs/README.md`).
