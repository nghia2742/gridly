# Release checklist

Follow these steps for every release. Run every command from the repository root.

## 1. Before you start

- [ ] The `ci` workflow is green on `develop`. It starts by itself only for pull requests and pushes to `main`, so run it by hand on `develop` (lint, typecheck, test, build, consumer, e2e).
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
- [ ] Open the playground preview (Vercel deploys one for each push to `develop`) and try paste, fill, undo, sort, filter, the error list and submit.

## 3. Prepare

- [ ] In `CHANGELOG.md`, rename `[Unreleased]` to the version and date, start a new empty `[Unreleased]`, and update the links at the bottom. The `/changelog` page of the site shows this file; it reads paragraphs and flat bullet lists only.
- [ ] Set `version` in `packages/core`, `packages/react` and `packages/themes` to the new version.
- [ ] Update [`API.md`](API.md) for any changed public API, and the README's supported environments and known limitations. Update the npm READMEs (`packages/*/README.md`) too: npmjs.com shows the ones in the published version, so a later fix needs a new version.
- [ ] Update the version-specific texts: the Gridly cell of the "Maturity" row and the "It is new" item in `apps/playground/app/docs/compare/page.tsx`.
- [ ] Open a pull request against `develop` with these changes and merge it after review.
- [ ] Cut `release/X.Y.Z` from `develop` and open a pull request from it into `main`. `develop` stays open for new work. A fix for this release goes on the release branch.

## 4. Publish

The [`publish`](../.github/workflows/publish.yml) workflow runs all of `ci` again on the chosen commit, packs the three packages and publishes them to npm. It starts by itself on every merge into `main`. A merge that does not raise the version publishes nothing: versions already on npm are skipped.

- [ ] First time only: set up trusted publishing (below).
- [ ] On GitHub, open **Actions → publish → Run workflow**, choose `release/X.Y.Z` and keep **Dry run** checked. In the `publish` job, check the version and the file lists.
- [ ] Merge the release pull request into `main` with **Create a merge commit**. **This publishes to npm and cannot be undone.** It also deploys the documentation site.
- [ ] Check that the `publish` run on `main` is green. If it stopped halfway, re-run its failed jobs, or start it by hand on `main` with **Dry run** unchecked.
- [ ] Tag the commit `vX.Y.Z` and push the tag.
- [ ] Create a GitHub release from the tag, with the changelog entry as its notes.

### Trusted publishing (once)

npm accepts the workflow itself instead of a token, so the repository stores no npm secret. On npmjs.com, open the settings of `@niano/gridly-core`, `@niano/gridly-themes` and `@niano/gridly`, and add the same trusted publisher to each:

| Field | Value |
|---|---|
| Publisher | GitHub Actions |
| Organization or user | `nghia2742` |
| Repository | `gridly` |
| Workflow filename | `publish.yml` |
| Environment name | leave empty |
| Allowed actions | `npm publish` |

Do this shortly before the release: npm drops a new trusted publisher that has not published within 2 days. See [npm's documentation](https://docs.npmjs.com/trusted-publishers).

## 5. After publishing

- [ ] If the release branch got its own commits, merge `main` back into `develop`. Then delete the release branch.
- [ ] In a new project, `npm install @niano/gridly @niano/gridly-themes react react-dom` and render the README quick start.
- [ ] Check that the production playground (<https://gridly-beta.vercel.app>) shows the release.
- [ ] Raise the versions in `examples/stackblitz/package.json` (`^0.1.0` does not match `0.2.0`) and open the StackBlitz link.
- [ ] Click "Open in StackBlitz" on the production playground. It installs the version in `packages/react/package.json`, so it needs no edit, but it works only once that version is on npm.

## Notes for 0.2.0

Delete this section after the release.

**Remind the owner of these before starting the release:**

- [ ] The owner gives the command for each step that others can see: version bump, `release/0.2.0` into `main`, npm publish, tag, GitHub release. A publish to npm cannot be undone.
- [ ] Merging `release/0.2.0` into `main` also publishes to npm. The docs describe 0.2.0, and the StackBlitz links in the README point at `main`.
- [ ] Run `pnpm perf` and compare with [`performance.md`](performance.md).
- [ ] Review pull request #117 (from an outside contributor, for issue #111). It targets `main`; change it to `develop`.
- [ ] Check whether issue #108 (IME test) is already covered by `e2e/ime.spec.ts`.

**Record a new demo video:**

- [ ] The current one predates 0.2.0. Ideas for what to add: the select and checkbox editors, hiding a column, the Undo and Redo buttons. The scenes are in `e2e/demo/demo.spec.ts`.
- [ ] `pnpm build`, `pnpm demo:video`, then `pnpm demo:convert` (needs ffmpeg). This replaces `gridly-demo.webm`, `.mp4` and `.gif` in `docs/assets/`.
- [ ] Keep the GIF small (now 10.3 MB): each new version stays in the git history, so commit only the final take.
- [ ] Update the alt text of the GIF in the README if the scenes change.

**Other items:**

- [ ] README: drop "(`height` is new in 0.2.0)" from the features, or keep it until most readers are on 0.2.0.
- [ ] Changelog: Zod became an optional peer dependency, so say in the release notes that apps using `schema` must install `zod`.
- [ ] `examples/stackblitz`: use `height`, a `select` column and a `checkbox` column.
- [ ] Issue #106 (typed CSV recipe) is covered by `parsers` and `csvParsers`; close or rewrite it.
- [ ] Do the manual checks in [`agents/testing.md`](agents/testing.md): real Excel and Google Sheets, Safari, Firefox, a touch device and an input method.
