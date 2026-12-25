# Git Branch Workflow

- Every task must be implemented on a dedicated branch.
- Never work directly on `main`, `master` or `develop`.
- Before starting, check the current branch and working tree.
- Never overwrite or discard uncommitted user changes.
- Create a branch from the latest `develop`, and open the pull request against `develop`. `main` is the deployed branch and only takes merges from a `release/X.Y.Z` branch, cut from `develop` at release time (`docs/RELEASE.md`).
- Use naming conventions:
  - feat/<issue-id>-<short-description>
  - fix/<issue-id>-<short-description>
  - refactor/<issue-id>-<short-description>
- Keep commits focused on the assigned task.
- Push the branch and create a Pull Request after all quality gates pass.
- Never merge the Pull Request without user approval.

Gridly example:

```text
feat/grid-001-pnpm-workspace
```
