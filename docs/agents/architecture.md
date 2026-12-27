# Repository architecture

Use a pnpm workspace monorepo.

```text
apps/
  playground/          # Next.js demo and consumer of the library
packages/
  core/                # Framework-independent grid logic
  react/               # React components, hooks and adapters
  themes/              # Optional default theme/styles
docs/
  TECH_STACK.md
  ARCHITECTURE.md
  ROADMAP.md
  API.md
```

## Rules

- `apps/playground` consumes packages through workspace dependencies.
- Packages must never import from the playground.
- `packages/core` must not depend on React or Next.js.
- `packages/react` must not depend on Next.js.
- Keep package boundaries real: do not use path aliases that bypass package exports.
- Do not split code into packages without a clear ownership boundary.

Three packages are published: `@niano/gridly`, `@niano/gridly-core` (a dependency of it) and `@niano/gridly-themes` (optional CSS). Add another only when there is a concrete consumer need.
