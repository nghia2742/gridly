# Gridly

Gridly is a reusable React data-grid library with a Next.js playground. The playground is a
consumer of the library, not the library itself.

See `docs/TECH_STACK.md`, `docs/ARCHITECTURE.md` and `docs/ROADMAP.md` for product and technical
decisions. Agent rules live in `AGENTS.md` and `docs/agents/`.

## Workspace layout

```text
apps/playground/   Next.js App Router demo (workspace consumer)
packages/core/     Framework-independent grid logic
packages/react/    React components, hooks and adapters
packages/themes/   Optional default styles
```

Workspace packages are published only after the release-preparation work. Until then every package
is private and consumed through workspace dependencies.

## Requirements

- Node.js >= 22
- pnpm 10.34.10 (provided by Corepack via the `packageManager` field)

Enable the Corepack shim once if `pnpm` is not on your PATH:

```bash
corepack enable pnpm
```

## Common scripts

Run these from the repository root:

| Script       | Command             | Purpose                                                                   |
| ------------ | ------------------- | ------------------------------------------------------------------------- |
| Install      | `pnpm install`      | Install and link all workspace packages                                   |
| Typecheck    | `pnpm typecheck`    | Build workspace packages, then run `typecheck` in every workspace package |
| Lint         | `pnpm lint`         | Lint the repository with ESLint flat config                               |
| Test         | `pnpm test`         | Build workspace packages, then run Vitest unit and integration tests      |
| Build        | `pnpm build`        | Run `build` in every workspace package                                    |
| Format       | `pnpm format`       | Format files with Prettier                                                |
| Check format | `pnpm format:check` | Verify formatting without writing                                         |

The equivalent recursive forms are `pnpm -r typecheck`, `pnpm -r build`, and so on.

## Playground

```bash
pnpm --filter playground dev
```

The `dev` script builds the workspace packages first, because the playground reads them from `dist/`.
After changing a package while the server runs, rebuild with `pnpm --filter "./packages/*" run build`.

The playground imports the library through workspace package exports, matching how a real consumer
uses the published package. It now includes a documentation site and interactive lab:

- `/` — landing page: a headline that follows the active row of a live grid, pasting from a spreadsheet,
  10,000 rows, theming and links to every guide.
- `/docs` — getting started, installation and guides for editing, selection and clipboard, fill and
  undo, custom cells and editors, columns, sorting and filtering, CSV, controlled state and theming,
  plus the keyboard shortcuts at `/docs/keyboard` and the API reference at `/docs/api`. The pages
  and sections in the sidebar are listed in `apps/playground/components/docs/docs-pages.ts`.
- `/playground` — every feature in one 10,000-row grid: editing with validation, sorting, filtering,
  column pinning, resizing and reordering, selection, clipboard, drag to fill, undo/redo, a controlled-state inspector, theme toggle and CSV
  import/export. The status column uses a shadcn `Badge` cell renderer and a shadcn `Select` editor;
  only visible rows plus overscan are in the DOM.

The playground uses shadcn/ui (Base UI preset) and Tailwind CSS for its own UI only; Gridly has no
shadcn/Tailwind dependency.

## Styling

Library styling is optional and does not require Tailwind. Import the default stylesheet once in
your app and override CSS variables or semantic classes from your own CSS:

```tsx
import "@gridly/themes/styles.css";

<Grid className="my-grid" data={rows} columns={columns} />;
```

The playground imports the stylesheet in `apps/playground/app/layout.tsx` and includes custom-theme
toggles on the landing page, playground and theming docs page. See `docs/API.md`
section 24 for semantic class names and `--gridly-*` theme tokens.

## Custom cells and editors

Each column can replace cell content with `cell` and the editing control with `renderEditor` while
Gridly keeps the `<td>` semantics, selection, focus, keyboard handling, validation and immutable
`onDataChange` boundary:

```tsx
import type { GridColumnDef } from "@gridly/react";

type User = {
  id: string;
  name: string;
  status: "active" | "paused";
};

const columns: GridColumnDef<User>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    cell: ({ value }) => <StatusBadge status={String(value)} />,
    renderEditor: ({ value, error, commit, cancel }) => (
      <StatusEditor value={String(value)} error={error} onCommit={commit} onCancel={cancel} />
    ),
  },
];
```

Custom renderers receive typed `row: TData`, `value`, stable IDs, column metadata and state flags;
custom editors must be on `editable: true` columns and receive `commit`/`cancel` plus validation
`error`. Invalid commits keep the editor open and render an accessible error; grid shortcuts ignore
keys originating inside a custom editor. The `/playground` route demonstrates this with
shadcn `Badge` and `Select`. See `docs/API.md` section 25 for the full contract.

## Controlled and uncontrolled state

`activeCell`, `cellSelection`, `sorting`, `columnFilters`, `columnSizing`, `columnPinning` and
`columnOrder` each support controlled and uncontrolled ownership without dual writes. Pass the controlled prop to make your state
authoritative (Gridly only proposes changes via `on*Change`); omit it and optionally pass a
`default*` prop to let Gridly own the state:

```tsx
import { useState } from "react";
import { Grid, type GridSortingState } from "@gridly/react";

const [sorting, setSorting] = useState<GridSortingState>([]);

<Grid data={users} columns={columns} sorting={sorting} onSortingChange={setSorting} />;
```

Callbacks always receive the complete next value, and rejecting an update is as simple as not
writing the controlled prop back. `data` remains consumer-authoritative via `data` +
`onDataChange` with no internal writable copy. See `docs/API.md` section 26 for all props, types,
defaults and edge behavior.

## CI

GitHub Actions run on pull requests and on pushes to `main`: install with a frozen lockfile, lint,
typecheck, test and build. A failing typecheck or test fails CI. Dependencies are cached through
`actions/setup-node` with `cache: pnpm`.
