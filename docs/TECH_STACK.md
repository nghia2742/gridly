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
| Icons | lucide-react, where needed | Avoid making icons mandatory in the core API |
| Docs code samples | Shiki 4.7.0 with its Dracula theme (comment colour lightened for contrast), playground only | Samples are highlighted in server components (`components/docs/highlight.ts`), so Shiki is not in the JavaScript a page starts with; a sample that changes in the browser (`LiveCodeBlock`) loads it with `import()` when it appears |

## Grid and data

| Area | Choice | Responsibility |
|---|---|---|
| Row model | Gridly (`packages/react/src/rowModel/`) | Sorting, filtering, pages and cell selection over row positions |
| Virtualization | TanStack Virtual, subject to compatibility verification | Visible row rendering |
| Validation | Built-in checks; optional Zod peer (`^3.25.0 || ^4`; 4.6.7 in the repo) | Editor-layer validation of cell values (core independent). A column `schema` is any `safeParse`-shaped validator; Zod is needed only when the app passes a Zod schema |
| Form handling | React Hook Form 7.94.0 (peer React ^16.8 \|\| ^17 \|\| ^18 \|\| ^19) | Active cell editing session only |
| App-specific state | No global store by default | Add a store only when a concrete state domain requires it |
| Data operations | Gridly core | Updates, batch operations and transactions |
| History | Gridly core | Undo/redo based on transactions |
| Selection/focus | Gridly interaction modules | Avoid duplicated ownership |

### TanStack version policy

Before an upgrade, confirm TanStack Virtual's current stable release and React adapter API, check React peer compatibility, and record the exact version in the manifest and this document.

TanStack Table supplied the row model and cell selection up to 0.3.0. Gridly's own row model replaced it, to sort, filter and edit large tables without an object per row.

### Verified TanStack versions (GRID-003)

Checked against official docs at https://tanstack.com/virtual/v3 on 2026-12-19.

| Package | Selected version | React peer | Notes |
|---|---|---|---|
| `@tanstack/react-virtual` | 3.15.4 | `react ^16.8 \|\| ^17 \|\| ^18 \|\| ^19`, same for `react-dom` | **React 19 support starts at 3.11.0**; versions 3.0.0–3.10.9 peer-cap React at 18. Pulls `@tanstack/virtual-core@3.22.2`. |

## Testing

| Tool | Responsibility |
|---|---|
| Vitest 5.1.2 | Unit tests (jsdom environment for DOM tests) |
| React Testing Library 16.3.3 | React integration tests (peer React ^18 OR ^19, React 19.3.1 OK) |
| jsdom 31.3.0 | DOM test environment (vitest peer any) |
| Playwright 1.61.0 (`@playwright/test`; Chromium, Firefox, WebKit) | Browser-level user flows and consumer integration |
| React Profiler / browser performance tools | Rendering and interaction profiling |

## Build and distribution

The published React package should:
- Export ESM and TypeScript declarations.
- Define package `exports`.
- Declare React and React DOM as peer dependencies where applicable.
- Avoid bundling duplicate React runtimes.
- Support tree-shaking where practical.
- Avoid browser-global access at module initialization.
- Be tested from a packed tarball in a clean consumer project.

The contract as built today (ESM only, entry points, CSS, peers) is in `docs/API.md` section 37; `tests/package-contract.test.ts` guards it. The packed-tarball consumer test is GRID-029.

Use a library build tool such as tsup or an equivalent only after verifying its current maintenance status and compatibility. The choice of build tool is an implementation detail, not part of the public API.

## Initial workspace layout

```text
gridly/
├── apps/
│   └── playground/
├── packages/
│   ├── core/
│   ├── react/
│   └── themes/
├── docs/
│   └── agents/            # agent rule files (see AGENTS.md)
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── AGENTS.md
```

## Dependency principles

- Keep `core` framework-independent.
- Keep `react` independent of Next.js.
- Do not require Tailwind, shadcn/ui, Zustand, or a particular router in consumer projects.
- Avoid installing both Zustand and TanStack Store unless separate, justified state domains require them.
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

Selected preset: `base-nova` (Base UI). Generated components currently added: `button`, `card`,
`badge`, `separator`, `alert`, `select` (icons in `select` are local SVGs so `lucide-react` is not a
playground dependency).
