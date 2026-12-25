# Release, delivery, and workflow rules

Read this when touching dependencies, package exports, CI, docs for release, definitions of done, or project status.

## Dependency and release rules

- Follow the dependency selection rules in `docs/agents/technology.md`; do not add a dependency without approval.
- Pin and verify compatible versions; do not blindly use `latest`.
- React and React DOM must not be bundled as duplicate runtime copies.
- Generate TypeScript declaration files.
- Configure package `exports`, `types`, and supported module formats.
- Test the packed artifact in a clean consumer fixture before publishing.
- Use semantic versioning and maintain a changelog.
- Never publish from a local development branch or without a successful CI build.
- Before any release work, read `docs/RELEASE.md` and remind the owner of the open items in its notes for that version, including the new demo video for 0.2.0.

## Definition of done

A feature is complete only when:

- Its behavior is documented.
- Its public API is typed and intentional.
- Relevant unit/integration tests pass.
- Keyboard and accessibility behavior are considered.
- It works in the playground as a package consumer.
- It does not introduce avoidable performance regressions.

## Task execution workflow

For every task — feature, bug fix, refactor, maintenance, documentation, or issue from `backlogs/issues/` — load and follow the `development-workflow` skill before doing any planning or implementation.

The skill is the single owner of the delivery sequence:

1. Intake and clarify the request and its acceptance criteria.
2. Plan, and get approval when the task is non-trivial or touches API, architecture, dependencies, or scope.
3. Implement the smallest coherent change with tests.
4. Verify the original acceptance criteria independently.
5. Review the actual diff independently.
6. Repair failures, then deliver with evidence.

Do not begin implementation before the skill is loaded, and do not skip its test, review, or delivery gates. Follow `docs/agents/git-workflow.md` for branches, commits, push and Pull Requests. Move GitHub Project statuses according to `backlogs/README.md`; only the user or an authorized merge workflow may set an issue to `Done`.
