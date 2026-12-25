# Cell types: design note for future types

Status: proposal, not implemented. Gridly ships `text`, `number`, `select` and `checkbox`. What users see is described on the Cell types docs page and in `docs/API.md` sections 19, 23 and 39.

## Today

One type's behaviour is spread over several files, each branching on the `editor` kind:

| Behaviour | Where |
|---|---|
| Which type a cell is, default validation | `packages/react/src/components/columnValidate.ts` (`cellKind`, `defaultColumnValidate`) |
| Reading typed or pasted text | `packages/react/src/editing/cellValue.ts` (`prepareCellValue`), `editing/options.ts` (`parseOption`, `parseBoolean`) |
| Editors | `packages/react/src/components/EditorCell.tsx`, `ChoiceEditors.tsx`, chosen in `GridCore.tsx` |
| Cell display | `builtInContent` in `GridCore.tsx` |
| Keys (typing opens, Space toggles) | `GridCore.tsx` (`handleKeyDown`, `toggleCheckbox`) |
| Paste | `packages/react/src/clipboard/paste.ts` |
| Copy and cut (cut writes `false` for a checkbox, else `""`) | `packages/react/src/clipboard/clipboard.ts` |
| CSV import and export | `packages/react/src/csv/csv.ts` (`convertCell`, `cellText`) |
| Error text for invalid numbers | `packages/react/src/form/useGridForm.ts` (`validationErrors`) |

Adding a type means finding and editing all of them.

## Proposal

One internal definition per type, looked up by `editor`:

| Member | Job |
|---|---|
| `parse(text, column)` | Text from the editor, paste or CSV to a value, or a failure with a message |
| `format(value, column)` | What the cell shows |
| `toText(value, column)` | What copy and CSV export write; must read back with `parse` |
| `validate(value, column)` | The default rule; `validate` and `schema` of the column still come first |
| `empty` | What cut writes |
| `equals(a, b)` | Whether a value changed |
| `Editor` | The built-in editor component |

Editor behaviour that differs by key (checkbox toggles with Space, text and number start typing) becomes flags on the definition. `writeEdits` stays the only write path, and it still does not validate.

## Migration order

1. Move the four existing types onto definitions with no behaviour change; the current tests must pass unchanged.
2. Add `date`, stored as `"YYYY-MM-DD"` text so it compares, sorts and serializes like a string. It is on the roadmap.
3. Add further types as chosen by requests from the [cell type form](https://github.com/nghia2742/gridly/issues/new?template=cell_type_request.yml) (label `cell-type`), most thumbs-up first.

Multi-select would store an array, so it needs `equals`: `packages/core/src/data/diff.ts` and `packages/core/src/history/replay.ts` compare with `Object.is`, which reports two equal arrays as different. Core would have to accept a comparison per column before such a type can ship.

## Public API

The definition stays internal until the built-in types and `date` have proven its shape. `renderEditor` remains the public extension point.
