# Contributing to Gridly

Thanks for helping. This guide covers the setup, the scripts, the tests and how changes get merged.

## Before you start

- Look for an existing [issue](https://github.com/nghia2742/gridly/issues), or open one, before a large change, so the scope is agreed first. The planned work is in [`backlogs/`](backlogs/README.md) and [`docs/ROADMAP.md`](docs/ROADMAP.md).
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
| Performance  | `pnpm perf`         | The 10,000-row benchmark; see [`docs/performance.md`](docs/performance.md) |
| Consumer     | `pnpm consumer`     | Install the packed packages into a clean project; see `docs/API.md` §38    |
| Demo video   | `pnpm demo:video`   | Record `docs/assets/gridly-demo.webm`; run `pnpm build` first              |
| Format       | `pnpm format`       | Format files with Prettier                                                 |
| Check format | `pnpm format:check` | Verify formatting without writing                                          |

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
- `/playground`: every feature in one 10,000-row grid, with a controlled-state inspector, a theme toggle and CSV import and export.

The playground uses shadcn/ui (Base UI preset) and Tailwind CSS for its own UI only; Gridly has no shadcn or Tailwind dependency.

### Deploying the playground

The public playground runs on Vercel at <https://gridly-beta.vercel.app>. `apps/playground/vercel.json` holds the install and build commands, which run from the repository root: they install the workspace, build the three packages, then build the playground. To connect the repository once:

1. In Vercel, choose **Add New → Project** and import the GitHub repository.
2. Set **Root Directory** to `apps/playground`. Vercel detects Next.js and uses the commands from `vercel.json`. Keep **Include files outside the root directory** on, since the build needs `packages/`.
3. Add the environment variable `ENABLE_EXPERIMENTAL_COREPACK=1`, so Vercel uses the pnpm version in the root `packageManager` field.
4. Set the Node.js version to 22.x and deploy.

Keep **Settings → Git → Production Branch** on `main`. Then a release, which merges into `main`, deploys to production; `develop` and every pull request get a preview URL. No secrets are needed: the GitHub star count is fetched without a token and cached for an hour.

## Tests

- Vitest runs in the `node` environment by default. Component tests need `// @vitest-environment jsdom` as their first line.
- jsdom has no layout, so tests that render `Grid` stub `clientHeight` and `clientWidth` so the virtualizer renders rows.
- `tests/themes-contract.test.ts` requires every `--gridly-*` token to have a default in `packages/themes/src/styles.css` and to be documented in `docs/API.md`.
- Playwright journeys live in `e2e/` and run against the built playground. See [`docs/agents/testing.md`](docs/agents/testing.md) for what each layer must cover.

## Branches, commits and pull requests

`develop` is the default branch, where work comes together; `main` only holds released code and takes pull requests from `release/*` branches alone (see [`docs/RELEASE.md`](docs/RELEASE.md)).

1. Branch from the latest `develop`, named `feat/<issue-id>-<short-description>`, `fix/...`, `refactor/...` or `docs/...`, for example `feat/grid-001-pnpm-workspace`. One task per branch.
2. Keep commits focused on that task. Do not add a dependency without agreeing it in the issue first.
3. Before you open the pull request, run `pnpm lint`, `pnpm typecheck` and `pnpm test`, plus `pnpm build` and `pnpm e2e` when you change UI behavior.
4. Update `docs/API.md` and the documentation pages when public behavior changes.
5. Open the pull request against `develop` and fill in the template. A maintainer reviews and merges it. A pull request into `main` from anything but a `release/*` branch fails the `branch-policy` check.

## CI

GitHub Actions run on pull requests and on pushes to `main` and `develop`: install with a frozen lockfile, lint, typecheck, test, build, the clean-consumer install and the end-to-end journeys. Pull requests into `main` also run `branch-policy`, which passes only for `release/*` branches. Any failing job fails CI. Dependencies are cached through `actions/setup-node` with `cache: pnpm`.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
