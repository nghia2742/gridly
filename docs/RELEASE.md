# Release checklist

Gridly is not published yet. Follow these steps for the first release and every release after it. Run every command from the repository root.

## 1. Before you start

- [ ] `main` is green in CI (lint, typecheck, test, build, consumer, e2e).
- [ ] Every issue going into the release is merged and set to `Done` on the GitHub Project.
- [ ] Pick the version with [Semantic Versioning](https://semver.org/). Before `1.0.0`, a breaking change bumps the minor version (`0.1.0` → `0.2.0`).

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
- [ ] For the first release only: remove `"private": true` from the three package manifests, and update the README install steps from workspace dependencies to `npm install @gridly/react @gridly/themes`.
- [ ] Update [`API.md`](API.md) for any changed public API, and the README's supported environments and known limitations.
- [ ] Open a pull request with these changes and merge it after review.

## 4. Publish

- [ ] `pnpm -r publish --access public` from a clean checkout of the merged commit. pnpm replaces `workspace:*` with the real version.
- [ ] Tag the commit `vX.Y.Z` and push the tag.
- [ ] Create a GitHub release from the tag, with the changelog entry as its notes.

## 5. After publishing

- [ ] In a new project, `npm install @gridly/react @gridly/themes react react-dom` and render the README quick start.
- [ ] Check that the production playground on Vercel shows the release.
