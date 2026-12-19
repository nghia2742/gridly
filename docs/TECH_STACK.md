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

## Grid and data

| Area | Choice | Responsibility |
|---|---|---|
| Table model | TanStack Table V9, subject to verification | Row/column models and supported table features |
| Virtualization | TanStack Virtual, subject to compatibility verification | Visible row rendering |
| Validation | Zod | Runtime validation of cell values |
| Form handling | React Hook Form | Active cell editing session only |
| App-specific state | No global store by default | Add a store only when a concrete state domain requires it |
| Data operations | Gridly core | Updates, batch operations and transactions |
| History | Gridly core | Undo/redo based on transactions |
| Selection/focus | TanStack feature where sufficient; otherwise Gridly interaction modules | Avoid duplicated ownership |

### TanStack version policy

TanStack Table and TanStack Virtual have independent release/versioning tracks. Do not assume their major versions must match.

Before implementation:
1. Confirm the current stable TanStack Table release and official V9 API documentation.
2. Confirm TanStack Virtual's current stable release and React adapter API.
3. Check React peer dependency compatibility.
4. Record exact versions in the root/package manifests and this document.
5. Add a small proof-of-concept for table state, selection and virtualization.

Do not copy V8 examples into a V9 implementation. Do not assume a feature exists in V9 until its current official documentation confirms it.

## Testing

| Tool | Responsibility |
|---|---|
| Vitest | Unit tests |
| React Testing Library | React integration tests |
| Playwright | Browser-level user flows and consumer integration |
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
