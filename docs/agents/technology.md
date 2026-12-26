# Technology rules

- TypeScript strict mode.
- React-compatible library package; React and React DOM are peer dependencies where applicable.
- Next.js App Router only in the playground.
- The row model and row and column virtualization are Gridly's own modules in `packages/react`.
- Only the cell being edited holds editor state; never create form state for every cell or row.
- Zod is an optional peer (`^3.25.0 || ^4`) and a devDependency for tests and the playground; the published package must not import it. Column `schema` is matched by its `safeParse` shape.
- Choose one owner for each state domain. Do not add two state libraries by default.
- Tailwind CSS may be used in the playground. The published library must not require consumers to use Tailwind.
- Default library styling must be opt-in or clearly documented, customizable, and isolated.
- Vitest, React Testing Library, and Playwright for tests.
- pnpm, ESLint, Prettier, and GitHub Actions.

Do not guess APIs from a different major version of a library. Before integrating one:

1. Verify the current official documentation.
2. Verify package versions and peer dependencies.
3. Record the selected versions in `docs/TECH_STACK.md`.
4. Add a small integration spike before building on it.

## Dependency Selection

- Agents should proactively identify when a task requires additional libraries or tools.
- Check existing dependencies before recommending new ones.
- Evaluate alternatives based on project compatibility, maintenance,
  performance, ecosystem, and complexity.
- Prefer existing dependencies when they are sufficient.
- Explain why a new dependency is needed and recommend the best option.
- Do not install new dependencies without approval.
- Never introduce a library solely because it is popular.
