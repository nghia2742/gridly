# Public API and compatibility

Read this when adding, changing, exporting, or documenting anything a consumer can import.

- Export only intentional public APIs from package entry points.
- Keep internal stores, implementation classes, and unstable helpers private.
- Use TypeScript generics for row data and typed column definitions.
- Support controlled and uncontrolled modes only where the behavior can be made predictable and documented.
- Provide callbacks for committed changes and relevant interaction state.
- Avoid breaking changes in patch/minor releases.
- Document breaking changes and migration steps for major releases.
- Do not expose TanStack-specific types as the only public API unless the project deliberately commits to that dependency as part of its contract.
