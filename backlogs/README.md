# Gridly Backlog

This folder contains a proposed, dependency-aware MVP backlog generated from the Gridly documentation.

## GitHub setup

The repository uses the GitHub Project `@nghia2742's gridly` for status tracking.

`Status` field options:
- Todo
- In Progress
- Testing
- In Review
- Done

Priority, Epic and Type are tracked as issue labels:

- Priority: `P0`, `P1`, `P2`
- Epic: `Foundation`, `Core`, `React Grid`, `Interaction`, `Editing`, `Clipboard`, `Table Features`, `Library API`, `Quality`, `Performance`, `Release Prep`
- Type: `Setup`, `Research`, `Feature`, `Test`, `Quality`, `Performance`, `Docs`, `Release`
- Estimate: not currently configured; add only if the team needs it.

Suggested additional labels:
- `agent-ready`
- `needs-human-decision`
- `core`
- `react`
- `interaction`
- `editing`
- `clipboard`
- `performance`
- `docs`
- `release`

## Status flow

The normal path is:

`Todo → In Progress → Testing → In Review → Done`

- **Todo**: scope, acceptance criteria and dependencies have been reviewed; the issue is ready to be picked up.
- **In Progress**: assigned to one agent and one branch; implementation is underway.
- **Testing**: implementation is complete and verification is running: unit tests, integration tests, E2E where applicable, and playground checks.
- **In Review**: PR is open; CI must be green and human review is required.
- **Done**: PR is merged, acceptance criteria are met, and docs/`docs/API.md` are updated if behavior or public API changed.

Regression transitions are allowed:
- `Testing → In Progress` when verification fails.
- `In Review → In Progress` or `In Review → Testing` when review requests changes.
- `Done` is terminal; open a follow-up issue if later work is needed.

## How to use

1. Create milestones based on `MILESTONES.md` or group issues by Epic in Projects.
2. Create GitHub Issues from the Markdown files in `issues/`.
3. Preserve the GRID-XXX identifier in each issue title, e.g. `[GRID-001] Create pnpm workspace monorepo`.
4. Set the issue dependencies using the Dependencies field. GitHub does not automatically enforce these textual dependencies.
5. Move only issues with clear scope and acceptance criteria to `Todo`.
6. Assign one agent to one issue/branch at a time and move the issue to `In Progress`.
7. Move the issue to `Testing`, then to `In Review` with an open PR. Mark it `Done` only after CI passes, tests pass and a human review is approved.

## Execution order

Start with:
- GRID-001 → GRID-002 and GRID-003
- GRID-004 → GRID-005 → GRID-006 → GRID-007
- GRID-008
- GRID-010 after GRID-003 and GRID-004
- GRID-011, GRID-012, GRID-015 in their dependency order

Some work can proceed in parallel only when package/API boundaries are agreed.

## Important planning note

The issue list is intentionally conservative. GRID-003 is a research/verification gate: confirm TanStack Table V9 and TanStack Virtual APIs before coding against them. The proposed API in `docs/API.md` is not frozen. Resolve any mismatch between official library APIs and Gridly's intended public API before implementation.

Do not start all issues at once. Keep a small `Todo` queue (2–4 tasks) and review every agent PR.
