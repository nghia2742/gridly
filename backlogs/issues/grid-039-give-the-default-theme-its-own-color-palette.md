# Give the default theme its own color palette

**ID:** GRID-039  
**Epic:** Library API  
**Priority:** P1  
**Type:** Quality  
**Dependencies:** GRID-021

## Objective

Replace the default color tokens in `@gridly/themes`, which copy the Tailwind palette, with one considered palette: one neutral family and one accent. Make every cell state easy to tell apart, and keep the token names unchanged.

## Context

Read `AGENTS.md` (rule map) and the relevant `docs/agents/*.md` files, plus:
- `docs/agents/react-ui.md` (styling, a11y)
- `docs/agents/public-api.md` (token defaults are part of the documented contract)
- `docs/API.md` section 24, Styling and theme tokens contract (GRID-021)

A design audit of `packages/themes/src/styles.css` and the playground found:

- Almost every default in `:where(:root)` is a Tailwind value: `#1f2937`, `#6b7280`, `#d1d5db`, `#f3f4f6`, `#f9fafb` (gray), `#dbeafe`, `#eff6ff`, `#2563eb` (blue), `#f0f9ff` (sky), `#b91c1c` (red). The grid looks like any Tailwind table.
- The grid accent `#2563eb` sits a few pixels from the site's primary `#1f2de6` (the Export CSV button), and the two blues clash.
- The grid grays (Tailwind gray) and the site grays (`#eef0f3`, `#cbd0d8`, `#464d58`) are two different families.
- The selection `#dbeafe`, active cell `#eff6ff` and fill target `#f0f9ff` mix two hues (blue and sky). On screen the active cell and the fill target look the same apart from their outlines.
- The row hover `#f9fafb` on `#ffffff` is about 1.02:1, which is effectively invisible.
- Every cell has horizontal and vertical borders of the same `#d1d5db`, so the grid looks heavy, like a spreadsheet.
- The column menu shadow is plain black (`rgb(0 0 0 / 15%)`), while the pin shadow is tinted slate.
- Number cells (salary, score) use proportional figures, so digits do not line up.
- The teal demo theme (`.demo-grid--custom` in `apps/playground/app/globals.css`) is also raw Tailwind (teal-200 selection, teal-700 borders on every cell). It needs a patch on `.gridly-header-state` to stay readable.

GRID-034 will add colors for changed and invalid cells. Those colors should come from the palette this issue defines.

## Scope

- [ ] Choose one neutral family (one hue, several lightness steps) and use it for `text`, `muted`, `border`, `header-bg`, `header-text`, `row-hover-bg` and `control-border`.
- [ ] Choose one accent and use it for `active-ring`, `fill-target-border`, `fill-handle` and `focus-ring-color`. Derive `selection-bg`, `active-bg` and `fill-target-bg` from the same hue at clearly different strengths.
- [ ] Give `row-hover-bg` a visible step from `bg` that stays lighter than `selection-bg`.
- [ ] Choose an `error` that belongs to the same palette (same lightness and chroma range as the accent).
- [ ] Make vertical cell borders quieter than horizontal ones.
- [ ] Tint the column menu shadow with the neutral hue so it matches the pin shadow.
- [ ] Enable `font-variant-numeric: tabular-nums` on data cells.
- [ ] Rework `.demo-grid--custom` in the playground so it shows a calm alternative theme and needs no extra class override.
- [ ] Update the default values in `docs/API.md` section 24.

## Decisions to make in the plan

- **Literal values or derived values:** either write literal values, or derive the tints from the accent token (for example `color-mix(in oklch, var(--gridly-color-active-ring) 16%, var(--gridly-color-bg))`) so that overriding one accent re-tints every state.
- **Quieter vertical borders:** either add a new token such as `--gridly-color-border-column`, which is a public API addition and needs a `docs/API.md` entry and a themes-contract update, or derive it from `--gridly-color-border` with no new token.
- **Default accent and the playground:** either make the default accent the site's primary `#1f2de6`, or keep a neutral library default and override it in the playground's `.demo-grid`.

## Out of scope

- Dark mode defaults for the grid. Open a follow-up issue.
- The playground shell and site palette (`:root` and `.dark` in `globals.css`), apart from the grid demo themes.
- Font family defaults. The library keeps `system-ui`; the playground may override `--gridly-font-family`.
- Renaming or removing any existing `--gridly-*` token.
- Do not add unrelated features.
- Do not introduce a new dependency without explaining why it is needed.
- Do not change public API contracts without updating `docs/API.md`.

## Acceptance criteria

- [ ] No default color in `:where(:root)` is a Tailwind palette value.
- [ ] All neutrals share one hue, and all accent-derived colors share one hue.
- [ ] Body text keeps a contrast of at least 4.5:1 on `bg`, `row-hover-bg`, `selection-bg`, `active-bg`, `fill-target-bg` and `header-bg`. Muted text keeps at least 4.5:1 on `bg`.
- [ ] `active-ring`, `focus-ring-color` and `error` keep at least 3:1 against the backgrounds they sit on (WCAG 1.4.11).
- [ ] Hover, selection, active cell and fill target can be told apart in a screenshot of the playground without relying on their outlines.
- [ ] Vertical borders are visibly lighter than horizontal borders.
- [ ] Numbers in a column line up digit by digit.
- [ ] The teal demo theme needs no extra class override.
- [ ] A test asserts the contrast ratios above from the defaults in `styles.css`.
- [ ] `tests/themes-contract.test.ts` passes, and `docs/API.md` lists the new defaults.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter playground dev
```

Attach before and after screenshots of the playground for the default and the custom theme. Each should show a hovered row, a selected range, the active cell and a fill drag.

## Deliverables

- Updated tokens and rules in `packages/themes/src/styles.css`.
- Updated demo themes in `apps/playground/app/globals.css`.
- Contrast test for the default tokens.
- Updated `docs/API.md` section 24.
- Pull request linked to this issue.
