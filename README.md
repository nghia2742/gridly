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

The playground imports the library through workspace package exports, matching how a real consumer
uses the published package.

The `/demo` route renders a 10,000-row virtualized dataset inside a shadcn/ui `Card`, using
`Badge`, `Button` and `Separator` around it: only visible rows plus overscan are in the DOM. The
playground uses shadcn/ui (Base UI preset) and Tailwind CSS for its own UI shell only.

## Styling

Library styling is optional and does not require Tailwind. Import the default stylesheet once in
your app and override CSS variables or semantic classes from your own CSS:

```tsx
import "@gridly/themes/styles.css";

<Grid className="my-grid" data={rows} columns={columns} />;
```

The playground imports the stylesheet in `apps/playground/app/layout.tsx` and includes custom-theme
toggles on the home page and `/demo` route. See `docs/API.md` section 24 for semantic class names
and `--gridly-*` theme tokens.

## CI

GitHub Actions run on pull requests and on pushes to `main`: install with a frozen lockfile, lint,
typecheck, test and build. A failing typecheck or test fails CI. Dependencies are cached through
`actions/setup-node` with `cache: pnpm`.
