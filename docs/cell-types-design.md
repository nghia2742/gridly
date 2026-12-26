# Cell types: design note

Status: implemented. Every built-in type is one definition in `packages/react/src/cellTypes/`. What users see is described on the Cell types docs page and in `docs/API.md` sections 19, 23, 39 and 42.

## How it works

`cellTypeOf(column, value)` in `cellTypes/index.ts` looks a type up by the `editor` of the column. Editing, clipboard, CSV, the form, sorting, filters and find all read the definition (`CellType` in `cellTypes/types.ts`):

| Member | Job |
|---|---|
| `valueKind` | How values behave for filters and sorting: text, number, date, datetime, list or boolean |
| `parse` | Text from the editor, paste or CSV to a value, or a failure with a message |
| `format` | What the cell shows |
| `toText` | What copy and CSV export write; `parse` reads it back as the same value |
| `validate` | The default rule; `validate` and `schema` of the column come first |
| `empty` | What cut and Delete write |
| `equals` | Whether a value changed, when `Object.is` is not enough |
| `compare` | The sort order, when it cannot be worked out from the values |
| `Editor` | The built-in editor component |

`writeEdits` in `GridCore.tsx` stays the only write path for cells, and it still does not validate.

## Decisions

- **Dates are text**, `"YYYY-MM-DD"`. They compare, sort and serialize like a string, and no time zone can move them to another day.
- **A multi-select stores an array**, so it needs `equals`. Core takes a comparison per column (`packages/core/src/data/diff.ts`, `packages/core/src/history/replay.ts`).
- **Currency and percent are not types.** They are the `format` of a number, because the row holds a plain number either way.

## Adding a type

1. Write the definition in `cellTypes/` and register it in `cellTypes/index.ts`.
2. Add its name to `GridEditorKind`, its messages to `labels.cells`, and new `gridly-*` classes to `tests/themes-contract.test.ts`.
3. Document it in `docs/API.md` section 42 and on the Cell types page.

New types are chosen by requests from the [cell type form](https://github.com/nghia2742/gridly/issues/new?template=cell_type_request.yml) (label `cell-type`), most thumbs-up first.

## Public API

The definition is internal. `renderEditor` and `cell` remain the public extension points.
