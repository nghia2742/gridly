# Testing as the owner would

Read this when you test a feature, run regression, review UI or UX, or change something listed in `docs/qa/core-features.md`. How the Playwright suite is built and its browser limits are in `docs/agents/testing.md`.

The `gridly-tester` agent (`.claude/agents/gridly-tester.md`) does this work. Any other agent or person can follow the same steps.

## Files

| File | Holds |
|---|---|
| `docs/qa/core-features.md` | What each core feature promises, and the test that proves it. |
| `docs/qa/shortcuts.md` | Every keyboard shortcut, and the test that proves it. |
| `docs/qa/findings.md` | Every bug and UX problem found, with steps, evidence and status. |
| `e2e/core-features.spec.ts` | Journeys where features meet, and known bugs marked `test.fail`. |
| `e2e/shortcuts.spec.ts` | The shortcuts that no other journey covers. |
| `tests/qa-ledger.test.ts` | Fails when a proof was renamed, removed or skipped, or when a shortcut has none. |

## Steps

1. **Know the change.** Read the pull request, the section of `docs/API.md` and the open findings.
2. **Regression.** `pnpm build`, then `pnpm e2e --project=chromium`; `pnpm test` for the unit tests. CI runs Chromium only. Run `--project=firefox` or `--project=webkit` only when the change could behave differently there or the owner asks, and say in the report which browsers ran.
3. **Core features.** A change that makes a promise in the ledger untrue is a regression, also when its author changed the test to match. Stop and ask Niano.
4. **Shortcuts.** Press each key that the change can touch, from `docs/qa/shortcuts.md`: with nothing selected, at the edges, in an open editor, and right after an edit, a paste and an undo. A new shortcut needs a line there and a test.
5. **Explore.** Write throwaway scripts outside the repo. Aim at places where features meet: sort, filter, pages, hidden and pinned columns, added rows and server rows, each with edit, paste, cut, Delete, fill, find, undo and save. After every action, press the next key a spreadsheet user would press.
6. **Look.** Take screenshots at 390, 768, 1366 and 1440 px, light and dark, and look at them. Check them against the list below.
7. **Record.** Add each finding, with evidence. Turn a bug into a test, so nobody has to work out the case twice.
8. **Report** to the owner of the change, and to Niano in plain words.

## What Niano expects

From Niano's own feedback. Add to it when Niano says something new.

- **Better than the others.** There are many grid libraries. "It works" is not enough.
- **Familiar.** It behaves like Excel or Google Sheets. A difference needs a reason.
- **Every shortcut works and is tested.** With real key presses in a browser.
- **Never silent.** A key or button that does nothing says why. Data is never lost or replaced without a word.
- **No error before a mistake.** A new row starts without errors; they appear after an edit or a save.
- **The grid does only what was asked.** Rows pasted past the end are dropped unless `pasteOverflow="addRows"`.
- **Tidy controls.** One compact menu bar above the grid: icons with labels when there is room, less when there is not. The right-click menu has copy and paste too.
- **Not all squares.** Menus and panels are easy to scan, with icons and clear groups.
- **Docs are visual and easy.** Every page has the same structure, short text, and each demo has Preview and Code tabs in one block, never two sections.
- **Little code, still flexible.** An example is short and has few steps. If a common need takes much code, that is a finding about the API.
- **Works on a phone.** The table is on the first screen.

## Recording

- **A finding** gets the next `BUG-` number and is never removed; only its status changes. It has the commit, the steps, what was expected, what happened, and its evidence.
- **A kind:** `bug` (breaks a promise, or loses or mixes up data) or `ux` (works, but not how Niano would want it).
- **A known bug** gets a test with `test.fail(...)` and its number. It passes while the bug is there and fails once it is fixed: then remove `test.fail`, set the finding to fixed, and add the test to the ledger.
- **Screenshots** go to the project folder, `/mnt/project-files/qa/<version>-<commit>/`, not into the repo.
- **A new core feature** gets a line in the ledger with a test. Changing or removing a line needs Niano's approval.
