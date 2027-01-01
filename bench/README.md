# Stress benchmark

Gridly 0.4.0 from npm (`prev`), the workspace Gridly (`next`) and AG Grid Community (`ag`) doing
the same work on the same data, in production builds, in headless Chromium.

```bash
pnpm bench                                       # everything; on an idle machine, takes long
pnpm bench --grids next,ag --rows 10k --ops mount,edit --runs 2
pnpm bench --label baseline                      # results/baseline.json
pnpm bench:size                                  # minified and gzip size of each grid
pnpm bench:report v040                           # results/v040.json to docs/performance.md and the site
```

- Options: `--grids`, `--rows` (10k, 50k, 100k, 500k, 1M), `--ops`, `--runs` (5; 3 at 1M),
  `--mode form|read`, `--timeout` (seconds per operation), `--label`.
- Results merge into `results/<label>.json` by rows, operation and grid. A label mixes runs, so
  use a new one per machine or per code change. Operation definitions are in the file.
- Browser: Playwright's Chromium, or set `BENCH_CHROMIUM` to an executable.
- Page: `?grid=prev|next|ag&rows=N&cols=12|120&mode=form|read`, `window.bench` (`src/ops.ts`).

An operation ends when its result is in the DOM and two frames have passed (`ms`; `ms to DOM` is
without the frames). Each one checks the cell text it should produce; a wrong one is a failure.

Both grids are edited the same way, with DOM events: click the cell, F2, type, Enter. Enter saves
and moves one row down in both (`enterNavigatesVerticallyAfterEdit` in AG Grid). `edit` times the
Enter; `edit1000` times the whole sequence, which includes the same two waits for the focused cell
in both.

What is not equal, so read the ratios with it in mind:

- Sort, filter and the jump to the last row use AG Grid's API, and Gridly's controlled sort and
  filter props (the jump sets `scrollTop`).
- Gridly runs as a form, with drafts, validation and a toolbar (one row less on screen). AG Grid
  edits its row objects in place and keeps no draft.
- AG Grid virtualizes columns always; Gridly from a number of columns up.
- At 12 columns of 160 px both grids overflow the 1200 px and scroll sideways.
