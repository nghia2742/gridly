# Performance

<!-- Written by `pnpm bench:report`. Do not edit by hand: change bench/report-markdown.mjs. -->

Gridly 0.3.0 from npm, Gridly 0.4.0 (this repository) and AG Grid Community 37.0.0 doing the same work on the same data. These are medians from one computer, not a promise. The same numbers, drawn, are on the site at `/docs/performance`.

## Conditions

|  |  |
| --- | --- |
| Date | 2026-12-27 |
| Browser | Chromium 159.0.8154.112, headless |
| Machine | Intel(R) Xeon(R) Processor @ 2.80GHz, 4 cores, 16 GB, Linux 6.18.44-fc-v5796 |
| Node, React | v22.24.0, 19.3.1 |
| Grid | 1200x700 grid, row height 35, 12 columns (120 for `scrollWide`) |
| Samples | 5 runs, each in a fresh page (3 from 1,000,000 rows); median |

## Method

An operation ends when its result is in the DOM and two frames have passed (`ms`). `ms to DOM` leaves out the frames. Each operation checks the text it should have produced. Scrolling is in frames per second, where 60 is the limit of the screen. A single edit of 20 to 30 ms is mostly waiting for the two frames, and its median moves by several milliseconds from one run to the next.

Cells are edited the same way in both grids, with DOM events: click, F2, type, Enter, which saves and moves one row down.

| Operation | What it does |
| --- | --- |
| `mount` | render to first rows |
| `sortText` | sort a text column ascending |
| `sortNumber` | sort a number column ascending |
| `filter` | text column contains "ab" |
| `edit` | commit an open editor (opening and typing not timed) |
| `edit1000` | 1000 edits one after another at 10k rows: average of open, type, commit (dom: commit to DOM) |
| `scroll` | 3 s of vertical scrolling, 300 px a frame |
| `lastRow` | jump to the true last row (10 s limit) |
| `scrollWide` | 3 s of horizontal scrolling over 120 columns, 100 px a frame (rows capped at 100k) |
| `paste5k` | paste 5,000 cells |
| `paste50k` | paste 50,000 cells |
| `undo` | undo a 5,000-cell paste |
| `selectAll` | Ctrl+A |
| `find` | type a value into the find bar |

## What is not equal

- Gridly runs as a form: it keeps a draft, validates each value and shows a toolbar (one row less on screen). AG Grid writes into its row objects and keeps no draft.
- Sort, filter and the jump to the last row use AG Grid's API, and Gridly's controlled sort and filter props (the jump sets `scrollTop`).
- AG Grid always virtualizes columns; Gridly from a number of columns up.
- Paste and find are not in AG Grid Community, so they are measured for Gridly only. Community can undo cell edits, but without paste there is no pasted block to undo.
- `selectAll`, `paste50k`, `undo` and `find` are Gridly only in this benchmark.

## Results

### 10,000 rows

| Operation | Metric | Gridly 0.3.0 | Gridly 0.4.0 | AG Grid Community 37.0.0 |
| --- | --- | --- | --- | --- |
| `mount` | ms | 94.3 | 49.7 | 126 |
| `mount` | ms to DOM | 89.1 | 45.4 | 112 |
| `mount` | heap MB | 11.8 | 5.2 | 11.6 |
| `sortText` | ms | 58.3 | 29.2 | 62.7 |
| `sortText` | ms to DOM | 54.3 | 25.4 | 52.3 |
| `sortNumber` | ms | 52.4 | 28.8 | 61 |
| `sortNumber` | ms to DOM | 48.5 | 24.7 | 50.6 |
| `filter` | ms | 39.1 | 22.2 | 57.7 |
| `filter` | ms to DOM | 34.8 | 17.8 | 46.5 |
| `edit` | ms | 66 | 29.8 | 25 |
| `edit` | ms to DOM | 61.5 | 8.4 | 7.9 |
| `edit1000` | ms | 38.1 | 9.5 | 8 |
| `edit1000` | ms to DOM | 22.4 | 2.2 | 2 |
| `scroll` | FPS | 58 | 60 | 60 |
| `scroll` | frames over 20 ms | 6 | 0 | 0 |
| `scroll` | blank frames | 0 | 0 | 0 |
| `lastRow` | ms | 34.2 | 18.8 | 62.4 |
| `lastRow` | ms to DOM | 20.6 | 15.4 | 44.4 |
| `scrollWide` | FPS | 49.4 | 60 | 60 |
| `scrollWide` | frames over 20 ms | 23 | 0 | 0 |
| `scrollWide` | blank frames | 0 | 0 | 0 |
| `paste5k` | ms | 78.3 | 46.3 | Enterprise only |
| `paste5k` | ms to DOM | 75.3 | 43.5 | Enterprise only |
| `paste50k` | ms | 198 | 137 | Enterprise only |
| `paste50k` | ms to DOM | 195 | 133 | Enterprise only |
| `undo` | ms | 54.9 | 21.4 | Paste is Enterprise only |
| `undo` | ms to DOM | 41 | 17.8 | Paste is Enterprise only |
| `selectAll` | ms | 27.4 | 25.6 | Not measured |
| `selectAll` | ms to DOM | 14.2 | 11 | Not measured |
| `find` | ms | 54.3 | 33.6 | Enterprise only |
| `find` | ms to DOM | 25.4 | 15.6 | Enterprise only |

### 100,000 rows

| Operation | Metric | Gridly 0.3.0 | Gridly 0.4.0 | AG Grid Community 37.0.0 |
| --- | --- | --- | --- | --- |
| `mount` | ms | 369 | 53.7 | 211 |
| `mount` | ms to DOM | 364 | 49.3 | 196 |
| `mount` | heap MB | 82 | 24.5 | 48.8 |
| `sortText` | ms | 596 | 112 | 337 |
| `sortText` | ms to DOM | 591 | 107 | 324 |
| `sortNumber` | ms | 452 | 59.7 | 273 |
| `sortNumber` | ms to DOM | 448 | 54.8 | 262 |
| `filter` | ms | 209 | 29.4 | 104 |
| `filter` | ms to DOM | 204 | 25.5 | 93 |
| `edit` | ms | 335 | 24.8 | 22.8 |
| `edit` | ms to DOM | 329 | 7.2 | 7.6 |
| `scroll` | FPS | 29.7 | 59.7 | 60 |
| `scroll` | frames over 20 ms | 89 | 1 | 0 |
| `scroll` | blank frames | 0 | 0 | 0 |
| `lastRow` | ms | 60.9 | 19.8 | 46.8 |
| `lastRow` | ms to DOM | 34.3 | 16.2 | 42.7 |
| `scrollWide` | FPS | 28.4 | 59.7 | 60 |
| `scrollWide` | frames over 20 ms | 80 | 1 | 0 |
| `scrollWide` | blank frames | 0 | 0 | 0 |
| `paste5k` | ms | 388 | 49.1 | Enterprise only |
| `paste5k` | ms to DOM | 383 | 45.7 | Enterprise only |
| `paste50k` | ms | 488 | 139 | Enterprise only |
| `paste50k` | ms to DOM | 483 | 136 | Enterprise only |
| `undo` | ms | 266 | 20.6 | Paste is Enterprise only |
| `undo` | ms to DOM | 260 | 17.2 | Paste is Enterprise only |
| `selectAll` | ms | 29.4 | 28.5 | Not measured |
| `selectAll` | ms to DOM | 26.9 | 10.1 | Not measured |
| `find` | ms | 217 | 93.1 | Enterprise only |
| `find` | ms to DOM | 131 | 76.2 | Enterprise only |

### 1,000,000 rows

| Operation | Metric | Gridly 0.3.0 | Gridly 0.4.0 | AG Grid Community 37.0.0 |
| --- | --- | --- | --- | --- |
| `mount` | ms | 3742 | 76.5 | 1223 |
| `mount` | ms to DOM | 3736 | 71.9 | 1207 |
| `mount` | heap MB | 764 | 217 | 414 |
| `sortText` | ms | 8252 | 1329 | 4787 |
| `sortText` | ms to DOM | 8248 | 1325 | 4777 |
| `sortNumber` | ms | 6567 | 442 | 3801 |
| `sortNumber` | ms to DOM | 6562 | 438 | 3790 |
| `filter` | ms | 2702 | 103 | 451 |
| `filter` | ms to DOM | 2697 | 98.9 | 439 |
| `edit` | ms | 4393 | 23.4 | 23.6 |
| `edit` | ms to DOM | 4388 | 9.5 | 7.9 |
| `scroll` | FPS | 7.3 | 59.7 | 59.3 |
| `scroll` | frames over 20 ms | 22 | 1 | 2 |
| `scroll` | blank frames | 0 | 0 | 0 |
| `lastRow` | ms | Could not reach it | 24.2 | 54.4 |
| `lastRow` | ms to DOM | Could not reach it | 19 | 50.4 |
| `scrollWide` | FPS | 30 | 59.7 | 60 |
| `scrollWide` | frames over 20 ms | 78 | 1 | 0 |
| `scrollWide` | blank frames | 0 | 0 | 0 |
| `paste5k` | ms | 4596 | 59.5 | Enterprise only |
| `paste5k` | ms to DOM | 4593 | 55.8 | Enterprise only |
| `paste50k` | ms | 4805 | 153 | Enterprise only |
| `paste50k` | ms to DOM | 4802 | 149 | Enterprise only |
| `undo` | ms | 4960 | 33 | Paste is Enterprise only |
| `undo` | ms to DOM | 4955 | 29.5 | Paste is Enterprise only |
| `selectAll` | ms | 153 | 19.1 | Not measured |
| `selectAll` | ms to DOM | 150 | 12.8 | Not measured |
| `find` | ms | 1712 | 670 | Enterprise only |
| `find` | ms to DOM | 1114 | 664 | Enterprise only |

## Download size

What an app that only shows a grid ships for it, React and Zod left out (`pnpm bench:size`).

|  | Minified kB | Gzip kB |
| --- | --- | --- |
| Gridly 0.3.0 | 349.4 | 109.6 |
| Gridly 0.4.0 | 231.1 | 78.3 |
| AG Grid Community 37.0.0 | 1058.2 | 297.3 |
| Gridly 0.4.0 styles (optional, not minified) | 50.2 | 8.4 |

## Run it yourself

```bash
pnpm install
pnpm bench --label mine   # on an idle machine; takes long
pnpm bench:report mine    # rewrites this file and the page's data
pnpm bench:size
```

[`bench/README.md`](../bench/README.md) has the options.
