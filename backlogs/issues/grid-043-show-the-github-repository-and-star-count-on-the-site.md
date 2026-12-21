# Show the GitHub repository and star count on the site

**ID:** GRID-043  
**Epic:** Release Prep  
**Priority:** P2  
**Type:** Docs  
**Dependencies:** GRID-030

## Objective

Show that Gridly is an open-source project: link the playground site to its GitHub repository, https://github.com/nghia2742/gridly, with the repository's live star count.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/agents/react-ui.md` (styling, a11y)
- `apps/playground/node_modules/next/dist/docs/` for fetch caching in Next.js 16 (the playground does not use Cache Components)

The site header, footer and home page link only to pages inside the site; nothing says where the source lives.

Decisions:
- The star count is fetched on the server from the GitHub REST API (`GET /repos/nghia2742/gridly`) in the root layout and revalidated every hour, so visitors never call GitHub and its rate limit does not apply to them.
- When the request fails, times out, is rate limited or returns an unexpected body, the link still shows, without a count.
- The link goes in the header and in the footer. It shows stars only.

## Scope

- [ ] A GitHub mark in `components/line-icon.tsx`.
- [ ] A GitHub link with the star count in the site header and the footer.
- [ ] A server-side star count fetch with an hourly revalidation and a fallback.

## Out of scope

- Forks, issues, release or license information.
- A GitHub token or any client-side request to GitHub.
- Do not add unrelated features.
- Do not introduce a new dependency.

## Acceptance criteria

- [ ] The header and footer link to the repository, with an accessible name that says where the link goes.
- [ ] Screen readers hear the star count in words, for example "12 stars".
- [ ] When the fetch fails, the links render without a count.
- [ ] Tests cover the rendering, the count and the fallback.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
```

Check the header and footer in the running playground.

## Deliverables

- The links, the fetch and the icon.
- Tests.
- Pull request linked to this issue.
