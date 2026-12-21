# Git Branch Workflow

## Branches

- `develop` is the default branch. Every task branches from the latest `develop` and its pull request targets `develop`.
- `main` holds released code only. It takes pull requests from `release/<version>` branches and nothing else: the `branch-policy` workflow fails any other pull request into `main`, and the `main` ruleset requires that check.
- Never work directly on `main`, `develop` or `master`.

## Tasks

- Every task must be implemented on a dedicated branch.
- Before starting, check the current branch and working tree.
- Never overwrite or discard uncommitted user changes.
- Create a branch from the latest target base branch.
- Use naming conventions:
  - feat/<issue-id>-<short-description>
  - fix/<issue-id>-<short-description>
  - refactor/<issue-id>-<short-description>
  - docs/<issue-id>-<short-description>
  - release/v<version>, for a release only (see `docs/RELEASE.md`)
- Keep commits focused on the assigned task.
- Push the branch and create a Pull Request after all quality gates pass.
- Never merge the Pull Request without user approval.

Gridly example:

```text
feat/grid-001-pnpm-workspace
```

## Releases

```text
feat/*, fix/*, docs/*  --PR-->  develop  --branch-->  release/v0.2.0  --PR-->  main
                                   ^                                           |
                                   +---------- PR main -> develop -------------+
```

After a release merges into `main`, open a pull request from `main` into `develop`, so the version bump and the changelog reach `develop`. Merge release pull requests into `main` with a merge commit, never squash or rebase, so `main` and `develop` keep a shared history.
