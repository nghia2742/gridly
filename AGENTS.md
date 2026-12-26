# Gridly — Agent Instructions

This file is the entry point for agent instructions. Read only the rule files relevant to the task.

## Task workflow (always)

- For every task (feature, bug fix, refactor, maintenance, documentation, or issue from `backlogs/issues/`), load and follow the `development-workflow` skill before planning or implementation.
- Follow the gates in `docs/agents/release.md`. Do not skip intake, plan/approval when required, tests, independent review, or delivery evidence.
- Move GitHub Project statuses according to `backlogs/README.md`; only the user or an authorized merge workflow may set an issue to `Done`.

## Rule map — read when...

| When you are working on... | Read |
|---|---|
| Product scope, MVP boundaries, non-goals | `docs/agents/product.md` |
| Repo layout, package boundaries, where code belongs | `docs/agents/architecture.md` |
| Stack choices, dependency selection, versions, TanStack verification | `docs/agents/technology.md` |
| Core data/state, identity, transactions, selection/history logic | `docs/agents/core-engine.md` |
| React UI, rendering, editing, keyboard/clipboard, styling, a11y | `docs/agents/react-ui.md` |
| Public API shape, exports, controlled/uncontrolled contracts, compatibility | `docs/agents/public-api.md` |
| Unit/integration/E2E test expectations | `docs/agents/testing.md` |
| Testing a feature in the browser, regression, UI/UX review, core features that must not change | `docs/agents/qa.md` |
| CI/release/packaging, dependency policy, definition of done, workflow gates | `docs/agents/release.md` |
| Git branches, commits, push, PR and merge approval | `docs/agents/git-workflow.md` |

## Project references

- `docs/TECH_STACK.md` — selected stack and versions
- `docs/ARCHITECTURE.md` — architecture notes
- `docs/ROADMAP.md` — delivery roadmap
- `docs/API.md` — public API contract (update when public API changes)
- `backlogs/README.md` — backlog and GitHub Project status flow
