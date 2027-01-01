# Gridly — Technology Stack

## Product definition

**Gridly** is a reusable React data-grid library with a Next.js playground.

The playground demonstrates the library; it is not the library itself. The architecture should make it possible to publish a usable npm package without rewriting the grid core.

## Repository and package management

| Area | Choice | Purpose |
|---|---|---|
| Package manager | pnpm | Workspace and dependency management |
| Repository | pnpm workspace monorepo | Separate playground and library packages |
| Language | TypeScript, strict mode | Type-safe public API and internals |
| Formatting | Prettier | Consistent formatting |
| Linting | ESLint | Static analysis |
| CI | GitHub Actions | Typecheck, lint, tests, build and package checks |

## Runtime and UI

| Area | Choice | Notes |
|---|---|---|
| Playground | Next.js App Router | Demo and integration environment only |
| UI library | React | Published React integration |
| Styling in playground | Tailwind CSS | Playground-only convenience |
| Library styling | CSS variables + semantic class names | Must not require Tailwind |
| UI primitives | Optional, internal to playground | Do not make shadcn/ui a consumer requirement |
| Icons | Small inline SVG | No icon dependency |
| Docs code samples | Shiki 4.7.0 with its Dracula theme (comment colour lightened for contrast), playground only | Samples are highlighted in server components (`components/docs/highlight.ts`), so Shiki is not in the JavaScript a page starts with; a sample that changes in the browser (`LiveCodeBlock`) loads it with `import()` when it appears |

## Grid and data

| Area | Choice | Responsibility |
|---|---|---|
| Row model | Gridly (`packages/react/src/rowModel/`) | Sorting, filtering, pages and cell selection over row positions |
| Virtualization | Gridly's own (`packages/react/src/virtual/`) | Visible row and column rendering |
| Validation | Built-in checks; optional Zod peer (`^3.25.0 || ^4`; 4.6.7 in the repo) | Editor-layer validation of cell values (core independent). A column `schema` is any `safeParse`-shaped validator; Zod is needed only when the app passes a Zod schema |
| App-specific state | No global store by default | Add a store only when a concrete state domain requires it |
| Data operations | Gridly core | Updates, batch operations and transactions |
| History | Gridly core | Undo/redo based on transactions |
| Selection/focus | Gridly interaction modules | Avoid duplicated ownership |

## Testing

| Tool | Responsibility |
|---|---|
| Vitest 5.1.2 | Unit tests (jsdom environment for DOM tests) |
| React Testing Library 16.3.3 | React integration tests (peer React ^18 OR ^19, React 19.3.1 OK) |
| jsdom 31.3.0 | DOM test environment (vitest peer any) |
| Playwright 1.61.0 (`@playwright/test`; Chromium in CI; Firefox and WebKit by hand) | Browser-level user flows and consumer integration |
| React Profiler / browser performance tools | Rendering and interaction profiling |

## Build and distribution

`scripts/build-package.mjs` compiles core and react with `tsc` to ESM and declarations, without source maps. The published contract is in `docs/API.md` section 37; `tests/package-contract.test.ts`, `tests/size-budget.test.ts` and `pnpm consumer` guard it.

The only runtime dependency of `@niano/gridly` is `@niano/gridly-core`. React and React DOM are peers, Zod is an optional peer.

## Dependency principles

- Keep `core` framework-independent.
- Keep `react` independent of Next.js.
- Do not require Tailwind, shadcn/ui, Zustand, or a particular router in consumer projects.
- Avoid a second state library unless separate, justified state domains require it.
- Prefer native platform APIs over dependencies for small utilities.
- Pin versions and verify peer dependencies before adding packages.

### Playground UI dependencies (GRID-021)

These packages are used only by `apps/playground`; no published Gridly package depends on them.

| Package | Version | Usage |
|---|---|---|
| `shadcn` | 4.24.1 | CLI component generation and `shadcn/tailwind.css` (dev dependency) |
| `tailwindcss` | 4.3.5 | Playground CSS (dev dependency) |
| `@tailwindcss/postcss` | 4.3.5 | Tailwind PostCSS integration (dev dependency) |
| `postcss` | 8.5.35 | CSS pipeline (dev dependency) |
| `tw-animate-css` | 1.5.0 | Playground animation utilities (dev dependency) |
| `@base-ui/react` | 1.10.0 | Primitive implementation for generated shadcn components |
| `class-variance-authority` | 0.7.1 | Component variants in generated shadcn components |
| `cn` | 0.5.2 | Class name merging in generated shadcn components |

Selected preset: `base-nova` (Base UI). Generated components currently added: `button`,
`badge`, `select` (icons in `select` are local SVGs so `lucide-react` is not a
playground dependency).
