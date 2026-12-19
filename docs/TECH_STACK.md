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

### Verified TanStack versions (GRID-003)

Checked against official docs at https://tanstack.com/table/v9 and https://tanstack.com/virtual/v3 on 2026-12-19.

| Package | Selected version | React peer | Notes |
|---|---|---|---|
| `@tanstack/react-table` | 9.3.1 | `react >= 18` | Stable V9 release; engines node >= 20. Pulls `@tanstack/table-core@9.3.1` and `@tanstack/react-store@^0.11.2`. |
| `@tanstack/react-virtual` | 3.15.4 | `react ^16.8 \|\| ^17 \|\| ^18 \|\| ^19`, same for `react-dom` | **React 19 support starts at 3.11.0**; versions 3.0.0–3.10.9 peer-cap React at 18. Pulls `@tanstack/virtual-core@3.22.2`. |
| `@tanstack/react-store` | 0.11.2 (transitive) | React 19 allowed | Satisfied by `react-table@9.3.1` dependency range `^0.11.2`. |

### Verified V9 API facts (GRID-003)

From official docs; supersede V8-shaped assumptions:

- React adapter entry point is `useTable({ features, columns, data })` from `@tanstack/react-table`, **not** `useReactTable`. Features are declared with `tableFeatures({ ... })`; the core row model is always included, sorting/filtering/pagination row models are slots on the features object (e.g. `sortedRowModel: createSortedRowModel()`).
- `createColumnHelper<typeof features, TData>()` takes two type parameters in V9. `accessorKey` plain-object column defs still work; `columnHelper.accessor('firstName', { cell: (props) => props.getValue() })` is the typed form.
- Table state is atomic: `table.atoms.<slice>.get()`, `table.store.state.<slice>` for direct reads; React re-renders via the `useTable` selector (second argument) or `table.Subscribe` with `source`/`selector`.
- **The single global `onStateChange` option is removed in V9.** Controlled slices use per-slice `state.<slice>` paired with `on<Slice>Change`, or external atoms via the `atoms` option. Gridly's controlled/uncontrolled contract must not promise `onStateChange`.
- `row.getAllCells()` exists on core rows. `row.getVisibleCells()` is provided by the column visibility feature slot (`columnVisibilityFeature`), not the core row model — the PoC used `getAllCells()` with core features only.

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
