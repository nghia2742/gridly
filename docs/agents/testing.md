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
