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
- [ ] `pnpm bench --label <name>`: compare with the last release (`prev`), and, if the numbers moved, `pnpm bench:report <name>` to rewrite [`performance.md`](performance.md) and the data of `/docs/performance`.
- [ ] Open the playground preview (Vercel deploys one for each push to `develop`) and try paste, fill, undo, sort, filter, the error list and submit.

## 3. Prepare

- [ ] In `CHANGELOG.md`, rename `[Unreleased]` to the version and date, start a new empty `[Unreleased]`, and update the links at the bottom. The `/changelog` page of the site shows this file; it reads paragraphs and flat bullet lists only.
- [ ] Set `version` in `packages/core`, `packages/react` and `packages/themes` to the new version.
- [ ] Update [`API.md`](API.md) for any changed public API, and the README's supported environments and known limitations. Update the npm READMEs (`packages/*/README.md`) too: npmjs.com shows the ones in the published version, so a later fix needs a new version.
- [ ] Raise the versions in `examples/stackblitz/package.json` to the new version (`^0.2.0` does not match `0.3.0`). The example installs from npm, so it cannot be opened between the merge and the end of the publish run.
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
- [ ] Open the StackBlitz link of the README.
- [ ] Click "Open in StackBlitz" on the production playground. It installs the version in `packages/react/package.json`, so it needs no edit, but it works only once that version is on npm.
