"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  actions,
  count,
  duration,
  grids,
  memory,
  rowCounts,
  scrolling,
  speedup,
  timing,
  type GridId,
  type Value,
} from "@/components/docs/performance-data";
import { cn } from "@/lib/utils";

const COLORS: Record<GridId, string> = {
  prev: "bg-(--bar-prev)",
  next: "bg-primary",
  ag: "bg-(--bar-ag)",
};

/** A replay of the measured times: one action, or all of them when `op` is null. */
type Race = { id: number; op: string | null; elapsed: number; still: boolean; done: boolean };

const longestOf = (rows: number, op: string | null) =>
  Math.max(
    0,
    ...actions
      .filter((action) => op === null || action.op === op)
      .flatMap((action) =>
        grids.map(({ id }) => {
          const time = timing(action.op, rows, id);
          return "value" in time ? time.value : 0;
        }),
      ),
  );

function useRace(rows: number) {
  const [race, setRace] = useState<Race | null>(null);
  const id = race?.done === false ? race.id : null;
  const op = race?.op ?? null;

  useEffect(() => {
    if (id === null) return;
    const total = longestOf(rows, op);
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // The first frame can carry a time from just before the start.
      const elapsed = Math.max(0, now - started);
      setRace((current) => current && { ...current, elapsed, done: elapsed >= total });
      if (elapsed < total) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [id, op, rows]);

  const start = (next: string | null) =>
    setRace((current) => ({
      id: (current?.id ?? 0) + 1,
      op: next,
      elapsed: 0,
      still: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
      done: false,
    }));

  return { race, start, stop: () => setRace(null) };
}

/** One grid's bar with its value, on a scale of `max`. */
function Bar({
  grid,
  value,
  max,
  format,
  race,
}: {
  grid: { id: GridId; name: string };
  value: Value;
  max: number;
  format: (value: number) => string;
  /** Present while this bar is being replayed. */
  race?: Race | undefined;
}) {
  if (!("value" in value)) {
    return (
      <li data-grid={grid.id} className="min-h-5 text-muted-foreground">
        {grid.name}: {value.missing}
      </li>
    );
  }
  const running = race !== undefined && !race.done;
  const shown = running ? Math.min(value.value, race.elapsed) : value.value;
  const width = (running && !race.still ? shown : value.value) / max;
  return (
    <li data-grid={grid.id} className="flex min-h-5 items-center gap-2.5" title={grid.name}>
      <span className="sr-only">{grid.name}: </span>
      {/* The room after the longest bar is for its value. */}
      <span
        aria-hidden="true"
        data-bar=""
        className={cn("h-3.5 min-w-[3px] shrink-0 rounded-r-sm", COLORS[grid.id])}
        style={{ width: `calc((100% - 5.5rem) * ${width})` }}
      />
      {running ? (
        <>
          <span aria-hidden="true" data-value="">
            {format(shown)}
          </span>
          <span className="sr-only">{format(value.value)}</span>
        </>
      ) : (
        <span data-value="">{format(value.value)}</span>
      )}
    </li>
  );
}

function Bars({
  values,
  format,
  max,
  race,
}: {
  values: (grid: GridId) => Value;
  format: (value: number) => string;
  /** The end of the scale; the largest value when left out. */
  max?: number;
  race?: Race | undefined;
}) {
  const all = grids.map((grid) => ({ grid, value: values(grid.id) }));
  const end = max ?? Math.max(1, ...all.map(({ value }) => ("value" in value ? value.value : 0)));
  return (
    <ul className="flex min-w-0 flex-col gap-1 text-sm tabular-nums">
      {all.map(({ grid, value }) => (
        <Bar key={grid.id} grid={grid} value={value} max={end} format={format} race={race} />
      ))}
    </ul>
  );
}

export function PerformanceComparison() {
  const [rows, setRows] = useState<number>(1_000_000);
  const { race, start, stop } = useRace(rows);

  return (
    <div className="mt-6 flex flex-col">
      {/* Stays below the site header while the times scroll by; see globals.css. */}
      <div className="race-controls">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2 text-muted-foreground">Rows in the table</legend>
          {rowCounts.map((size) => (
            <label key={size} className="relative">
              <input
                type="radio"
                name="performance-rows"
                value={size}
                checked={rows === size}
                onChange={() => {
                  stop();
                  setRows(size);
                }}
                className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
              />
              <span className="flex min-h-11 items-center rounded-lg bg-secondary px-4 font-medium tabular-nums peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                {count(size)}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="race-play">
          <Button
            className="h-12 px-5 text-base max-[392px]:px-3 sm:h-12"
            onClick={() => start(null)}
          >
            Watch it in real time
          </Button>
          {/*
            Said once when a replay starts and once when it ends, never per frame. It has no width
            of its own, so its words never move the button.
          */}
          <p
            role="status"
            className="flex min-h-12 w-0 min-w-0 flex-1 items-center text-xs leading-tight text-muted-foreground sm:text-sm"
          >
            {race === null ? "" : race.done ? "That was the real speed." : "Running in real time…"}
          </p>
        </div>
      </div>

      <ul aria-label="Legend" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {grids.map(({ id, name }) => (
          <li key={id} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("size-3 rounded-[3px]", COLORS[id])} />
            {name}
          </li>
        ))}
      </ul>

      <ul aria-label="Time for each action" className="mt-3 border-t">
        {actions.map(({ op, label }) => {
          const { factor, note } = speedup(op, rows);
          return (
            <li
              key={op}
              data-op={op}
              onClick={() => start(op)}
              className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 border-b py-4 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring @[640px]:grid-cols-[11rem_minmax(0,1fr)_8rem] @[640px]:gap-x-5"
            >
              <h3 className="font-semibold">
                {/* The click reaches the row, which replays it. */}
                <button
                  type="button"
                  aria-label={`${label}: watch it in real time`}
                  className="cursor-pointer text-left outline-none"
                >
                  {label}
                </button>
              </h3>
              <div className="col-span-2 row-start-2 @[640px]:col-span-1 @[640px]:row-start-auto">
                <Bars
                  values={(grid) => timing(op, rows, grid)}
                  format={duration}
                  race={race && (race.op === null || race.op === op) ? race : undefined}
                />
              </div>
              <p className="col-start-2 row-start-1 text-right @[640px]:col-start-3 @[640px]:row-start-auto">
                <strong className="block text-2xl leading-tight font-bold tracking-[-0.03em] text-primary tabular-nums">
                  {factor}
                </strong>
                <span className="block text-sm text-muted-foreground">{note}</span>
              </p>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 grid gap-8 @[640px]:grid-cols-2">
        <div data-block="scrolling" className="flex min-w-0 flex-col gap-2">
          <h3 className="font-semibold">Scrolling</h3>
          <p className="text-sm text-muted-foreground">
            Frames per second. Higher is better; 60 is the screen&apos;s limit.
          </p>
          <Bars
            values={(grid) => scrolling(rows, grid)}
            format={(fps) => `${Math.round(fps)} FPS`}
            max={60}
          />
        </div>
        <div data-block="memory" className="flex min-w-0 flex-col gap-2">
          <h3 className="font-semibold">Memory</h3>
          <p className="text-sm text-muted-foreground">
            Used by the page once the table is open. Lower is better.
          </p>
          <Bars
            values={(grid) => memory(rows, grid)}
            format={(megabytes) => `${Math.round(megabytes)} MB`}
          />
        </div>
      </div>
    </div>
  );
}
