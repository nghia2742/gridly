# 10,000-row performance (GRID-027)

How the playground behaves with 10,000 rows, measured in a real browser, and how to repeat it. These are measurements on one laptop, not a promise: they say nothing about frame rates, other browsers or other machines.

## Run it yourself

```bash
pnpm build
pnpm perf
```

`pnpm perf` runs `e2e/perf/performance.spec.ts` with `playwright.perf.config.ts` (one worker, no retries). It prints the results and writes them, with the environment, to `test-results/performance.json`. Run it with nothing else busy on the machine. It is not part of `pnpm e2e` or CI, because timings on shared runners are not stable enough to assert on.

## Conditions of the run below

| | |
|---|---|
| Date | 2026-12-21 |
| Browser | Chromium 149.0.7827.55 through Playwright 1.61.0, headless, viewport 1440 x 900 |
| Machine | Intel Core i5-10210U (8 logical cores, 1.6 GHz base), 16 GB, Windows 11 |
| Server | `next start` of the production build of `apps/playground` (Node 22.19.0) |
| Data | `/playground` with its default settings: 10,000 generated rows (`createPeople`, always the same), 12 columns |
| Features on | Editing as a form (changes, errors, undo), sorting, filtering, pinning, resizing, column moving, state inspector, CSV panel, async email check |
| Grid | Row height 35 px, overscan 5 |
| Sampling | Every measurement is 7 runs, each from a fresh page load. Median, then minimum to maximum |

## How the time is measured

The clock starts in the page right before the action and stops when the result is on screen and two animation frames have painted. Clicks run inside the page, so they have no Playwright round trip. Key presses (edit, paste, undo) go through Playwright and add a few milliseconds.

The small operations bottom out at about 200 ms in this setup: editing one cell takes the same in a 100-row grid as in a 10,000-row grid. Treat that as the floor of the method (a key press through the automation plus two frames), not as the cost of the operation. Compare rows with that floor, not with zero.

"Longest task" is the longest main-thread task over 50 ms the browser reported during the operation. "DOM changes" and "Rows touched" count what a `MutationObserver` on the table body saw. They show how much of the page was rebuilt, not how many React renders ran. A 0 for "Rows touched" next to some DOM changes (scrolling, sorting) means the changes landed on the table body itself, such as rows being replaced or reordered, not inside a row.

## Results

| Measurement | Median ms | Min–max ms | Longest task ms | DOM changes | Rows touched |
|---|---|---|---|---|---|
| Navigation to first row visible | 292 | 210–571 | – | – | – |
| Scroll to the last row | 252.9 | 239.2–345.4 | 63 | 0 | 0 |
| Sort by name (text) | 273 | 246.1–313.8 | 147 | 37 | 0 |
| Sort by salary (number) | 271.5 | 226.7–285.3 | 110 | 37 | 0 |
| Filter role contains "Designer" | 201.5 | 114.4–228.2 | 56 | 33 | 2 |
| Edit one cell, 10,000 rows | 220.1 | 179.6–301.6 | 106 | 16 | 1 |
| Edit one cell, 1,000 rows | 208.7 | 181.5–290.4 | 61 | 16 | 1 |
| Edit one cell, 100 rows | 202.4 | 200–300.1 | 52 | 16 | 1 |
| Paste 50 cells | 220.5 | 203.2–339.5 | 103 | 132 | 10 |
| Paste 5,000 cells (1,000 x 5) | 284.3 | 278.9–324.2 | 91 | 223 | 17 |
| Paste 50,000 cells (10,000 x 5) | 637.8 | 580.5–1147 | 486 | 223 | 17 |
| Undo the 5,000-cell paste | 535.1 | 393.9–863.4 | 155 | 221 | 17 |
| Sort by name after the 5,000-cell paste | 450.4 | 333.8–638.7 | 277 | 38 | 1 |

Other numbers from the same run: 17 rows mounted at the top and 17 at the last row (limit below), JS heap about 21 MB after load.

### How steady they are

This laptop was not otherwise idle, and full runs differ. Across three full runs on the same day the medians were: sort by name 247, 231 and 273 ms; edit one cell, 10,000 rows 220, 404 and 220 ms; undo of the 5,000-cell paste 190, 198 and 535 ms. Read differences under about 100 ms, and any single median, with that in mind; the table above is the last run.

## What the numbers say

- **Only visible rows are mounted.** With a 900 px viewport, 17 rows are in the DOM at the top and at the last row, out of 10,000. The test asserts at most viewport rows + 2 x overscan + 2 = 24.
- **Interactions stay near the floor.** Sorting 10,000 rows, filtering, scrolling and editing finish within roughly 100 ms of the floor, with the longest task at or under about 150 ms.
- **A paste touches only what is visible.** Pasting 50 or 5,000 cells changes 10 or 17 mounted rows, not thousands. The 5,000-cell paste (the Phase 2 target) takes about 285 ms against a floor of 200 ms.
- **Edits are not slower with more rows** in these runs: 100, 1,000 and 10,000 rows are within the noise.
- **Large pastes cost more.** 50,000 cells took a median of 638 ms with a task of up to 486 ms (maximum 1.1 s over 7 runs), a pause people would notice. That is ten times the 5,000 cells the roadmap targets.
- **Undo and sorting after a big paste** were the least steady (undo 190 to 535 ms between runs, sort 253 to 450 ms). They stay under a second.

## Findings and follow-ups

No bottleneck is severe at the target scale (10,000 rows, a 5,000-cell paste), so there is no follow-up issue. Two limits are worth knowing, and should become issues if users hit them:

- A paste of tens of thousands of cells freezes the page for about half a second or more.
- Undo and sorting after a very large paste vary the most between runs.

Not measured: scrolling frame rates (no unsupported FPS claim is made), memory growth over a long session, other browsers, slower or mobile devices, and rows with custom cell renderers.

## Wide grids: column virtualization

The benchmark opens `/playground?columns=120` (or `300`): 10,000 rows, the 12 people columns followed by number columns, the Name column pinned left, every column editable. `columnVirtualization=on` or `off` in the address gives both sides of the comparison from one build. The numbers below were measured on the former `/playground/wide` page (1,000 rows of number columns, the last column also pinned right, `?virtual=0` for off) and have not been re-measured on the playground. `pnpm perf` runs `e2e/perf/wide-columns.spec.ts` after the 10,000-row benchmark and writes `test-results/performance-wide.json`. Five runs per measurement, each from a fresh page load, median shown. Viewport 1440 x 900.

Conditions: Chromium 158.0.8127.88 through Playwright 1.61.0, headless, `next start` of the production build, 4 vCPU Xeon @ 2.3 GHz Linux container, 16 GB, 2026-12-21. This is a different machine from the table above, so compare rows within this table only.

| Grid | Cells in `tbody` | Navigation to first row (ms) | Scroll to the middle column (ms) | Longest task while scrolling (ms) | 30 arrow presses (ms) |
|---|---|---|---|---|---|
| 120 columns, virtualization on | 357 | 124 | 150 | 67 | 1,536 |
| 120 columns, virtualization off | 2,520 | 243 | 302 | 148 | 2,663 |
| 300 columns, virtualization on | 357 | 188 | 138 | 80 | 2,164 |
| 300 columns, virtualization off | 6,300 | 246 | 515 | 265 | 8,653 |

"30 arrow presses" is 30 key presses through Playwright (each adds its round trip, so it is not the cost of a single move) until the 31st column is active. The first run of the same benchmark on this machine gave the same picture (for example 1,583 and 2,963 ms for 120 columns, 2,208 and 8,392 ms for 300).

What it says:

- **The DOM no longer grows with the column count.** 357 cells (17 mounted rows by 21 mounted columns, the pinned two included) for 120 and for 300 columns, against 2,520 and 6,300.
- **Moving and scrolling stay roughly flat from 120 to 300 columns** with virtualization on; with it off, 30 arrow presses grow from 2.7 s to 8.7 s.
- **Per-render work still grows with the column count** (layout and header lookups run for every column on each render). The longest main-thread task during the key presses was 125 and 189 ms for 120 columns and 297 and 708 ms for 300 columns in two runs, against 90 to 105 ms and 249 to 291 ms with virtualization off, where a key press only moves a CSS class. That is the least steady number here, and a follow-up if wide grids of 300 columns or more matter. Not measured: scroll frame rates, memory, rows with custom renderers.

The 12-column playground of the 10,000-row benchmark is below the threshold, so column virtualization is off there. Its medians before and after this change are within the run-to-run noise described above (for example sort by name 177 and 175 ms, paste of 5,000 cells 143 and 157 ms, edit one cell in 10,000 rows 143 and 169 ms).
