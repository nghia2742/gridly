# Gridly Backlog

This folder contains a proposed, dependency-aware MVP backlog generated from the Gridly documentation.

## Recommended GitHub setup

Create a GitHub Project with these fields:
- Status: Backlog, Ready, In Progress, In Review, Testing, Done
- Priority: P0, P1, P2
- Epic: Foundation, Core, React Grid, Interaction, Editing, Clipboard, Table Features, Library API, Quality, Performance, Release Prep
- Type: Setup, Research, Feature, Test, Quality, Performance, Docs, Release
- Estimate: XS, S, M, L

Suggested labels:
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

## How to use

1. Create milestones based on `MILESTONES.md` or group issues by Epic in Projects.
2. Create GitHub Issues from the Markdown files in `issues/`.
3. Preserve the GRID-XXX identifier in each issue title, e.g. `[GRID-001] Create pnpm workspace monorepo`.
4. Set the issue dependencies using the Dependencies field. GitHub does not automatically enforce these textual dependencies.
5. Move only issues with clear scope and acceptance criteria to `Ready`.
6. Assign one agent to one issue/branch at a time.
7. Require a PR, tests and human review before marking Done.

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

Do not start all issues at once. Keep a small ready queue (2–4 tasks) and review every agent PR.
