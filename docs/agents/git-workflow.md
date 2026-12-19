# Git Branch Workflow

- Every task must be implemented on a dedicated branch.
- Never work directly on `main` or `master`.
- Before starting, check the current branch and working tree.
- Never overwrite or discard uncommitted user changes.
- Create a branch from the latest target base branch.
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
