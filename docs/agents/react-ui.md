# React UI and interaction rules

Read this when working on React components, rendering, focus, editing, clipboard, keyboard input, styling, or accessibility.

## React and rendering

- Render only visible rows plus a configurable overscan range.
- Never render every row of a large table; 1,000,000 rows are tested.
- Keep cell components small and avoid broad subscriptions that rerender the entire grid for one cell edit.
- Use stable callbacks and memoization only where profiling shows value.
- Do not access `window`, `document`, or other browser globals during module initialization.
- Browser-only behavior must be guarded and initialized after mount or in an interaction handler.
- Verify SSR and hydration behavior in the Next.js playground.
- Support custom cell renderers and editors through documented extension points.

## Editing and validation

- Separate focus, selection, and editing state.
- Support commit and cancel behavior.
- Define when Enter, Escape, Tab, and blur commit or cancel.
- Validate the proposed value before committing it.
- Keep parsing, validation, and formatting responsibilities explicit.
- Handle IME composition, including Vietnamese input. Do not commit or navigate while an IME composition is active.
- Do not couple the core data engine to a form or UI library.

## Clipboard and keyboard

- Start with TSV serialization and parsing.
- Define behavior for quoted values, tabs, newlines, empty cells, and trailing newlines.
- Paste multiple cells as one transaction.
- Document behavior when pasted data exceeds the current row or column bounds.
- Do not assume browser clipboard permissions; provide a graceful fallback and test supported browsers.
- Prevent grid shortcuts from interfering with normal text editing or IME composition.

## Styling and accessibility

- Do not require Tailwind or shadcn/ui in consumer projects.
- Provide semantic class names and CSS variables/design tokens.
- Allow consumers to provide class names, styles, renderers, and theme overrides.
- Use appropriate grid/row/gridcell semantics and keyboard focus behavior.
- Provide accessible names and visible focus indicators.
- Test keyboard navigation with assistive-technology-friendly semantics.
