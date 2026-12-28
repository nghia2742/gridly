# Contributing to Gridly

Thanks for helping, and welcome if this is your first contribution. This guide covers what we accept, the setup, the scripts, the tests and how changes get merged.

## What we accept

| Your change                                                     | What to do                                                                                          |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A bug report                                                    | [Open an issue](https://github.com/nghia2742/gridly/issues/new/choose) with steps to reproduce      |
| A bug fix you can reproduce, a docs fix or a real-world example | Open a pull request, and say how to reproduce the bug if it fixes one                               |
| A new feature, a public API change or a new dependency          | [Open an issue](https://github.com/nghia2742/gridly/issues/new/choose) first and wait for agreement |
| Only new tests, or a large refactor nobody asked for            | Please don't send it; we don't accept these                                                         |

Tests that come with a fix or a feature are welcome, and expected. Gridly aims to stay small and simple to use, so a good idea can still be turned down if it grows the API too much. Asking in an issue first saves you that work.

## Before you start

- Look for an existing [issue](https://github.com/nghia2742/gridly/issues) before you start, so you don't repeat work someone else is doing. The planned work is in [`backlogs/`](backlogs/README.md) and [`docs/ROADMAP.md`](docs/ROADMAP.md).
- Product scope, package boundaries and the public API are described in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/TECH_STACK.md`](docs/TECH_STACK.md) and [`docs/API.md`](docs/API.md).
- Rules for coding agents live in [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md) and [`docs/agents/`](docs/agents/). They apply to human contributors too.

## Requirements

- Node.js >= 22
- pnpm 10.34.10 (provided by Corepack through the `packageManager` field)

Enable the Corepack shim once if `pnpm` is not on your PATH:

```bash
corepack enable pnpm
```

## Workspace layout

```text
apps/playground/   Next.js App Router documentation site and demo (a workspace consumer)
packages/core/     Framework-independent grid logic
packages/react/    React components, hooks and adapters
packages/themes/   Optional default styles
```

Inside the repository, the playground uses the packages through workspace dependencies. `@niano/gridly-core`, `@niano/gridly` and `@niano/gridly-themes` are published to npm; the workspace root and the playground are private.

## Scripts

Run these from the repository root; some tests resolve files from the current directory.

| Script       | Command             | Purpose                                                                    |
| ------------ | ------------------- | -------------------------------------------------------------------------- |
| Install      | `pnpm install`      | Install and link all workspace packages                                    |
| Typecheck    | `pnpm typecheck`    | Build workspace packages, then run `typecheck` in every workspace package  |
| Lint         | `pnpm lint`         | Lint the repository with ESLint flat config                                |
| Test         | `pnpm test`         | Build workspace packages, then run Vitest unit and integration tests       |
| Build        | `pnpm build`        | Run `build` in every workspace package                                     |
| End to end   | `pnpm e2e`          | Real-browser journeys with Playwright; run `pnpm build` first              |
| Performance  | `pnpm bench`        | The stress benchmark; see [`bench/README.md`](bench/README.md)             |
| Consumer     | `pnpm consumer`     | Install the packed packages into a clean project; see `docs/API.md` §38    |
| Demo video   | `pnpm demo:video`   | Record `docs/assets/gridly-demo.webm`; run `pnpm build` first              |
| Demo convert | `pnpm demo:convert` | Make `gridly-demo.mp4` and `.gif` from the webm; needs ffmpeg (see below)  |
| Format       | `pnpm format`       | Format files with Prettier                                                 |
| Check format | `pnpm format:check` | Verify formatting without writing                                          |

`pnpm demo:convert` turns the recorded webm into an H.264 MP4 and a GIF under 10 MB, because a `.webm` does not render inline on GitHub, Reddit or X. Install ffmpeg first (`winget install Gyan.FFmpeg`, `brew install ffmpeg` or `apt install ffmpeg`); the script exits with that hint if it is missing. To use only part of the recording, pass `-- --start <s> --duration <s>`; the other flags are listed at the top of `scripts/demo-convert.mjs`.

Run one test file, or one test by name:

```bash
pnpm vitest run packages/react/src/components/Grid.sort.test.tsx
pnpm vitest run packages/react/src/components/Grid.sort.test.tsx -t "part of test name"
```

## Playground

```bash
pnpm --filter playground dev
```

The `dev` script builds the workspace packages first, because packages resolve each other through `dist/`, not `src/`. After changing a package while the server runs, rebuild with `pnpm --filter "./packages/*" run build`. The exception is `@niano/gridly-themes/styles.css`, which is served from `src/`.

The playground imports the library through workspace package exports, as a real consumer would:

- `/`: the landing page.
- `/docs`: getting started, the guides, the keyboard shortcuts at `/docs/keyboard` and the API reference at `/docs/api`. The pages and sections in the sidebar are listed in `apps/playground/components/docs/docs-pages.ts`.
- `/playground`: every feature in one grid (10,000 rows by default, up to 1,000,000), with a controlled-state inspector, a theme toggle and CSV import and export.

The playground uses shadcn/ui (Base UI preset) and Tailwind CSS for its own UI only; Gridly has no shadcn or Tailwind dependency.

### Deploying the playground

The public playground runs on Vercel at <https://gridly-beta.vercel.app>. `apps/playground/vercel.json` holds the install and build commands, which run from the repository root: they install the workspace, build the three packages, then build the playground. To connect the repository once:

1. In Vercel, choose **Add New → Project** and import the GitHub repository.
2. Set **Root Directory** to `apps/playground`. Vercel detects Next.js and uses the commands from `vercel.json`. Keep **Include files outside the root directory** on, since the build needs `packages/`.
3. Add the environment variable `ENABLE_EXPERIMENTAL_COREPACK=1`, so Vercel uses the pnpm version in the root `packageManager` field.
4. Set the Node.js version to 22.x and deploy.

After that, every push to `main` deploys to production, and a push to any other branch gets a preview URL. The preview of `develop` keeps one address, <https://gridly-git-develop-nghia2742s-projects.vercel.app>. The `ignoreCommand` in `vercel.json` skips a push that changes nothing in `apps/playground`, `packages/` or the root pnpm files, so a docs-only merge does not rebuild the site. It builds when it cannot find the last deployed commit, for example after a force push. Use **Redeploy** to build anyway. Vercel Web Analytics is on for the project: the root layout renders `<SiteAnalytics />` (`<Analytics />` from `@vercel/analytics`) only when `VERCEL` is set, so local and other hosts load no analytics script. Page views are under **Analytics** in the Vercel project. To leave your own visits out, open <https://gridly-beta.vercel.app/?analytics=off> once in each browser you use; `?analytics=on` counts them again. The choice is kept in that browser's storage for that address, so clearing site data or using a private window resets it. No secrets are needed: the GitHub star count is fetched without a token and cached for an hour.

## Tests

- Vitest runs in the `node` environment by default. Component tests need `// @vitest-environment jsdom` as their first line.
- jsdom has no layout, so tests that render `Grid` stub `clientHeight` and `clientWidth` so the virtualizer renders rows.
- `tests/themes-contract.test.ts` requires every `--gridly-*` token to have a default in `packages/themes/src/styles.css` and to be documented in `docs/API.md`.
- Playwright journeys live in `e2e/` and run against the built playground. See [`docs/agents/testing.md`](docs/agents/testing.md) for what each layer must cover.

## Branches, commits and pull requests

1. Branch from the latest `develop`, named `feat/<issue-id>-<short-description>`, `fix/...` or `refactor/...`, for example `feat/grid-001-pnpm-workspace`. One task per branch.
2. Keep commits focused on that task. Do not add a dependency without agreeing it in the issue first.
3. Before you open the pull request, run `pnpm lint`, `pnpm typecheck` and `pnpm test`, plus `pnpm build` and `pnpm e2e` when you change UI behavior.
4. Update `docs/API.md` and the documentation pages when public behavior changes.
5. Open the pull request against `develop`, not `main`, and fill in the template. A maintainer reviews and merges it. `main` is the released, deployed branch; it only takes merges from a `release/X.Y.Z` branch, cut from `develop` at release time.

## CI

GitHub Actions run on pull requests and on pushes to `main`: install with a frozen lockfile, lint, typecheck, test, build and the end-to-end journeys. Any failing job fails CI. Dependencies are cached through `actions/setup-node` with `cache: pnpm`.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
