# 10,000-row performance (GRID-027)

How the playground behaves with 10,000 rows, measured in a real browser, and how to repeat it. These are measurements on one machine, not a promise: they say nothing about frame rates, other browsers or other machines.

## Run it yourself

```bash
pnpm build
pnpm perf
```

`pnpm perf` runs `e2e/perf/performance.spec.ts` with `playwright.perf.config.ts` (one worker, no retries). It prints the results and writes them, with the environment, to `test-results/performance.json`. Run it with nothing else busy on the machine. It is not part of `pnpm e2e` or CI, because timings on shared runners are not stable enough to assert on.

## Conditions of the run below

| | |
|---|---|
| Date | 2026-12-22 |
| Browser | Chromium 159.0.8154.112 through Playwright 1.61.0, headless, viewport 1440 x 900 |
| Machine | 4 vCPU Xeon @ 2.1 GHz, 16 GB, Linux container |
| Server | `next start` of the production build of `apps/playground` (Node 22.24.0) |
| Data | `/playground` with its default settings: 10,000 generated rows (`createPeople`, always the same), 12 columns |
| Features on | Editing as a form (changes, errors, undo), sorting, filtering, pinning, resizing, column moving, state inspector, CSV panel, async email check |
| Grid | Row height 35 px, overscan 5 |
| Sampling | Every measurement is 7 runs, each from a fresh page load. Median, then minimum to maximum |

## How the time is measured

The clock starts in the page right before the action and stops when the result is on screen and two animation frames have painted. Clicks run inside the page, so they have no Playwright round trip. Key presses (edit, paste, undo) go through Playwright and add a few milliseconds.

The small operations bottom out at about 85 ms in this setup: editing one cell takes that long even in a 100-row grid. Treat that as the floor of the method (a key press through the automation plus two frames), not as the cost of the operation. Compare rows with that floor, not with zero.

"Longest task" is the longest main-thread task over 50 ms the browser reported during the operation. "DOM changes" and "Rows touched" count what a `MutationObserver` on the table body saw. They show how much of the page was rebuilt, not how many React renders ran. A 0 for "Rows touched" next to some DOM changes (scrolling, sorting) means the changes landed on the table body itself, such as rows being replaced or reordered, not inside a row.

## Results

| Measurement | Median ms | Min–max ms | Longest task ms | DOM changes | Rows touched |
|---|---|---|---|---|---|
| Navigation to first row visible | 175 | 125–320 | – | – | – |
| Scroll to the last row | 104.8 | 77.6–161.3 | 50 | 0 | 0 |
| Sort by name (text) | 131.5 | 90.4–272.7 | 206 | 37 | 0 |
| Sort by salary (number) | 127.4 | 91–159.8 | 94 | 37 | 0 |
| Filter role contains "Designer" | 72.8 | 60.5–221.9 | – | 33 | 2 |
| Edit one cell, 10,000 rows | 120.7 | 102.8–142.2 | 63 | 16 | 1 |
| Edit one cell, 1,000 rows | 85.1 | 72.9–90.4 | – | 16 | 1 |
| Edit one cell, 100 rows | 88.2 | 72.5–345.7 | – | 16 | 1 |
| Paste 50 cells | 133.7 | 98–148.1 | 55 | 132 | 10 |
| Paste 5,000 cells (1,000 x 5) | 166.5 | 142.6–180.4 | 103 | 223 | 17 |
| Paste 50,000 cells (10,000 x 5) | 368.4 | 351.1–417.2 | 332 | 223 | 17 |
| Undo the 5,000-cell paste | 99.2 | 77.3–126.5 | 55 | 221 | 17 |
| Sort by name after the 5,000-cell paste | 138 | 119.7–223 | 97 | 38 | 1 |

A dash under "Longest task" means the browser reported no task over 50 ms. Other numbers from the same run: 17 rows mounted at the top and 17 at the last row (limit below), JS heap about 38 MB after load.

### How steady they are

This is one full run. Single samples can be far from the median (one 100-row edit took 346 ms against a median of 88 ms), and an earlier version measured on a laptop on 2026-12-21 gave medians about twice as high, with undo between 190 and 535 ms across three runs. Do not compare the two runs: the machine, the browser and the code all differ. Read differences under about 50 ms as noise.

## What the numbers say

- **Only visible rows are mounted.** With a 900 px viewport, 17 rows are in the DOM at the top and at the last row, out of 10,000. The test asserts at most viewport rows + 2 x overscan + 2 = 24.
- **Interactions stay near the floor.** The medians for sorting 10,000 rows, filtering, scrolling and editing are within about 50 ms of the floor. The longest task was 206 ms, in one sort.
- **A paste touches only what is visible.** Pasting 50 or 5,000 cells changes 10 or 17 mounted rows, not thousands. The 5,000-cell paste (the Phase 2 target) takes about 167 ms against a floor of 85 ms.
- **An edit costs a little more with 10,000 rows**: about 35 ms over 100 or 1,000 rows, which are the same.
- **Large pastes cost more.** 50,000 cells took a median of 368 ms with a task of up to 332 ms, a pause people would notice. That is ten times the 5,000 cells the roadmap targets.

## Findings and follow-ups

No bottleneck is severe at the target scale (10,000 rows, a 5,000-cell paste), so there is no follow-up issue. Two limits are worth knowing, and should become issues if users hit them:

- A paste of tens of thousands of cells freezes the page for about a third of a second here, and longer on a slower machine.
- Undo after a large paste varied the most between the runs on the earlier laptop.

Not measured: scrolling frame rates (no unsupported FPS claim is made), memory growth over a long session, other browsers, slower or mobile devices, and rows with custom cell renderers.

## Wide grids: column virtualization

The benchmark opens `/playground?columns=120` (or `300`): 10,000 rows, the 12 people columns followed by number columns, the Name column pinned left, every column editable. `columnVirtualization=on` or `off` in the address gives both sides of the comparison from one build. `pnpm perf` runs `e2e/perf/wide-columns.spec.ts` after the 10,000-row benchmark and writes `test-results/performance-wide.json`. Five runs per measurement, each from a fresh page load, median shown. Viewport 1440 x 900.

Conditions: the same machine, browser, server and date as the table above.

| Grid | Cells in `tbody` | Navigation to first row (ms) | Scroll to the middle column (ms) | Longest task while scrolling (ms) | 30 arrow presses (ms) |
|---|---|---|---|---|---|
| 120 columns, virtualization on | 221 | 400 | 86 | – | 1,211 |
| 120 columns, virtualization off | 2,040 | 624 | 175 | 205 | 1,815 |
| 300 columns, virtualization on | 221 | 710 | 121 | 79 | 1,812 |
| 300 columns, virtualization off | 5,100 | 1,126 | 472 | 321 | 3,638 |

"30 arrow presses" is 30 key presses through Playwright (each adds its round trip, so it is not the cost of a single move) until the 31st column is active.

What it says:

- **The DOM no longer grows with the column count.** 221 cells (17 mounted rows by 13 mounted columns, the pinned one included) for 120 and for 300 columns, against 2,040 and 5,100.
- **Moving and scrolling grow less with virtualization on.** From 120 to 300 columns, 30 arrow presses go from 1.2 s to 1.8 s with it on, and from 1.8 s to 3.6 s with it off.
- **Loading still grows with the column count**, because the playground generates values for every column of 10,000 rows first.
- **Per-render work still grows with the column count** (layout and header lookups run for every column on each render). The longest main-thread task during the key presses was under 50 ms for 120 columns and 109 ms for 300, against 77 and 255 ms with virtualization off. Not measured: scroll frame rates, memory, rows with custom renderers.

The 12-column playground of the 10,000-row benchmark is below the threshold, so column virtualization is off there.
