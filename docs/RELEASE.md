# Release checklist

Follow these steps for every release. Run every command from the repository root.

## 1. Before you start

- [ ] `develop` is green in CI (lint, typecheck, test, build, consumer, e2e).
- [ ] Every issue going into the release is merged and set to `Done` on the GitHub Project.
- [ ] Pick the version with [Semantic Versioning](https://semver.org/). Before `1.0.0`, a breaking change bumps the minor version (`0.1.0` → `0.2.0`).

- [ ] Create the release branch from the latest `develop`: `git switch develop`, `git pull`, `git switch -c release/vX.Y.Z`. Only `release/*` branches can merge into `main`.

## 2. Verify

- [ ] `pnpm install --frozen-lockfile`
- [ ] `pnpm lint`
- [ ] `pnpm typecheck`
- [ ] `pnpm test`: unit, integration and package-contract tests.
- [ ] `pnpm build`, then `pnpm e2e`: the Playwright journeys.
- [ ] `pnpm consumer`: packs the packages, installs them in a clean project, compiles, renders on the server and hydrates (`docs/API.md` section 38).
- [ ] `pnpm perf`: compare with [`performance.md`](performance.md), and update it if the numbers moved.
- [ ] Open the playground preview (Vercel deploys one for each pull request) and try paste, fill, undo, sort, filter, the error list and submit.

## 3. Prepare

- [ ] In `CHANGELOG.md`, rename `[Unreleased]` to the version and date, start a new empty `[Unreleased]`, and update the links at the bottom.
- [ ] Set `version` in `packages/core`, `packages/react` and `packages/themes` to the new version.
- [ ] Update [`API.md`](API.md) for any changed public API, and the README's supported environments and known limitations.
- [ ] Commit these changes on the `release/vX.Y.Z` branch and open a pull request into `main`. CI and the `branch-policy` check must pass. Merge it with a merge commit, not squash or rebase.

## 4. Publish

- [ ] From a clean checkout of the merged commit, build the packages (`pnpm --filter "./packages/*" run build`), then `pnpm -r publish --dry-run` and check the file lists. Then `pnpm -r publish`: pnpm replaces `workspace:*` with the real version and skips the private root and playground. Each package sets `publishConfig.access: public`.
- [ ] Tag the commit `vX.Y.Z` and push the tag.
- [ ] Create a GitHub release from the tag, with the changelog entry as its notes.

## 5. After publishing

- [ ] In a new project, `npm install @niano/gridly @niano/gridly-themes react react-dom` and render the README quick start.
- [ ] Check that the production playground (<https://gridly-beta.vercel.app>) shows the release.
- [ ] Open a pull request from `main` into `develop` and merge it, so the version bump and the changelog reach `develop`.
