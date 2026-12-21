# Rewrite the README and add open-source repository files

**ID:** GRID-044  
**Epic:** Release Prep  
**Priority:** P1  
**Type:** Docs  
**Dependencies:** GRID-030, GRID-043

## Objective

Make the repository read as an open-source product: a README that tells a visitor what Gridly is and how to use it, a license, contribution and security guides, issue and pull request templates, and repository metadata on GitHub.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/agents/release.md`
- `docs/API.md` (code samples in the README must match it)
- `apps/playground/app/docs/page.tsx` (installation and quick start)

The README is written for contributors: workspace layout, scripts and CI, with long API excerpts that repeat `docs/API.md`. It has no screenshot, feature list or short usage example. The repository has no license, description, homepage or topics on GitHub.

Decisions:
- License: MIT.
- No `CODE_OF_CONDUCT.md` and no Discussions for now.
- No homepage until the playground is deployed.

## Scope

- [ ] Rewrite `README.md` for users: what Gridly is, a screenshot, features, status, quick start, documentation links, contributing and license.
- [ ] Move contributor content (requirements, layout, scripts, playground, branches and pull requests, CI) to `CONTRIBUTING.md`.
- [ ] Add `LICENSE` (MIT), `SECURITY.md`, issue templates and a pull request template.
- [ ] Add `license`, `repository` and `homepage` fields to the package manifests.
- [ ] Set the repository description and topics on GitHub, and turn off the unused wiki.

## Out of scope

- Publishing packages to npm.
- Deploying the playground.
- Do not add unrelated features.
- Do not introduce a new dependency.

## Acceptance criteria

- [ ] The README quick start matches `docs/API.md` and the getting started page.
- [ ] No contributor content is lost; it lives in `CONTRIBUTING.md`.
- [ ] GitHub shows the MIT license, the description and the topics.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
```

Check the README and templates as rendered on GitHub.

## Deliverables

- The README, contributor guide, license, security policy and templates.
- Pull request linked to this issue.
