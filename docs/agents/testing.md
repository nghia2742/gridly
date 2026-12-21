# Testing requirements

Read this when adding or changing behavior, writing tests, or evaluating whether a task is ready for review.

## Unit tests

- Data updates and stable row identity.
- Transactions and undo/redo.
- Selection ranges and navigation.
- Clipboard parse/serialize.
- Validation and editor value parsing.

## Integration tests

- Cell editing lifecycle.
- Sorting/filtering with focus and selection.
- Virtualized rendering.
- Custom renderers and editors.
- Controlled/uncontrolled state behavior.

## E2E tests

- Keyboard navigation.
- Copy/paste and multi-cell paste.
- IME composition scenarios where automation permits.
- Validation errors.
- Undo/redo.
- Consumer-style import in the playground.

### Running and limits (GRID-026)

- Journeys are in `e2e/`; `playwright.config.ts` serves the built playground with `next start`. Run `pnpm build`, then `pnpm e2e`. First time on a machine: `pnpm exec playwright install chromium`. CI runs the same in the `e2e` job and keeps traces of failures.
- Playwright is pinned to 1.61.0 so it matches Chromium revision 1228; a newer Playwright needs a newer browser download.
- **Chromium only.** The clipboard journeys grant `clipboard-read` and `clipboard-write`; Firefox and WebKit have no such permission in Playwright, so they are not covered. A real browser asks the user for this permission, which the tests skip.
- Chromium on Windows turns line feeds on the clipboard into CRLF. Tests compare normalized text. Gridly itself writes the text from `serializeTsv`.
- Not covered: IME composition (automation cannot drive it), pasting from a real spreadsheet application, and touch.
- A drag (fill, selection) needs its target inside the viewport, so those specs set a taller viewport.
