"use client";

import Link from "next/link";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { Keys } from "@/components/keys";
import { PictureList } from "@/components/docs/picture-list";
import { ActionBar, CellInput, ErrorLines, Stack } from "@/components/docs/sketch-parts";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/utils";
import { useDoneSteps, type PlayStep } from "./play-steps";

const columns: GridSketchProps["columns"] = [
  { label: "Name", width: 110 },
  { label: "Score", width: 96, align: "right" },
];

const table = (
  first: SketchCell = "92",
  second: SketchCell = "78",
  props: Partial<GridSketchProps> = {},
) => (
  <GridSketch
    columns={columns}
    rows={[
      ["Maya", first],
      ["Jon", second],
    ]}
    {...props}
  />
);

interface Step {
  id: PlayStep;
  title: string;
  text: ReactNode;
  art: ReactNode;
}

const groups: Array<{ id: string; label: string; steps: Step[] }> = [
  {
    id: "edit",
    label: "Edit",
    steps: [
      {
        id: "edit",
        title: "Edit a cell",
        text: (
          <>
            Double-click it, press <Keys>F2</Keys> or just type.
          </>
        ),
        art: table("", "78", {
          overlay: { draw: (cell) => <CellInput box={cell(0, 1)} value="92" /> },
        }),
      },
      {
        id: "paste",
        title: "Paste from a spreadsheet",
        text: (
          <>
            Press <Keys>Ctrl/Cmd + V</Keys> on the first cell.
          </>
        ),
        art: table({ text: "85", mark: "selected" }, { text: "90", mark: "selected" }),
      },
      {
        id: "undo",
        title: "Undo it",
        text: (
          <>
            <Keys>Ctrl/Cmd + Z</Keys> takes back the whole paste.
          </>
        ),
        art: table({ text: "92 ↶", mark: "active" }, "78 ↶"),
      },
    ],
  },
  {
    id: "select",
    label: "Select and fill",
    steps: [
      {
        id: "range",
        title: "Drag a range",
        text: (
          <>
            Drag across cells, or press <Keys>Shift + Arrow keys</Keys>.
          </>
        ),
        art: table("92", "78", {
          rows: ["Maya", "Jon"].map((name, row) => [
            { text: name, mark: "selected" },
            { text: row === 0 ? "92" : "78", mark: "selected" },
          ]),
          pointer: [1, 1],
        }),
      },
      {
        id: "fill",
        title: "Fill from the corner",
        text: "Drag the small square down. Two numbers count on.",
        art: table(
          { text: "92", mark: "active" },
          { text: "92", mark: "target", step: 1 },
          { handle: [0, 1], pointer: [1, 1] },
        ),
      },
      {
        id: "copy",
        title: "Copy or cut",
        text: (
          <>
            Press <Keys>Ctrl/Cmd + C</Keys> or <Keys>Ctrl/Cmd + X</Keys>.
          </>
        ),
        art: table({ text: "92", mark: "target" }, { text: "78", mark: "target" }),
      },
    ],
  },
  {
    id: "columns",
    label: "Columns",
    steps: [
      {
        id: "menu",
        title: "Open the column menu",
        text: "The dots in a header hold sort, filter, pin and hide.",
        art: table("92", "78", {
          columns: [columns[0]!, { ...columns[1]!, dots: true }],
          pointer: [-1, 1, 0.9],
        }),
      },
      {
        id: "arrange",
        title: "Pin or drag a column",
        text: "Pin it from the menu, or drag its header.",
        art: table("92", "78", {
          columns: [{ ...columns[0]!, pinned: true }, columns[1]!],
          pointer: [-1, 1],
        }),
      },
      {
        id: "restore",
        title: "Hide it, then bring it back",
        text: "All columns in any menu shows it again.",
        art: table("", "", { columns: [columns[0]!, { label: "Score", hidden: true }] }),
      },
    ],
  },
  {
    id: "save",
    label: "Save",
    steps: [
      {
        id: "bad",
        title: "Paste a bad value",
        text: "Paste a word into Score. It stays, marked.",
        art: table({ text: "abc", mark: "invalid" }),
      },
      {
        id: "find",
        title: "Find it in the error list",
        text: "Click the line under the grid to go to the cell.",
        art: <ErrorLines count="1 error" items={["Row 1, Score: not a number"]} current={0} />,
      },
      {
        id: "save",
        title: "Save once",
        text: "Fix the errors, then Save changes sends everything.",
        art: (
          <Stack>
            <ActionBar
              summary="2 changed cells"
              buttons={[{ label: "Save changes", primary: true }]}
            />
            {table({ text: "92", mark: "changed" }, { text: "80", mark: "changed" })}
          </Stack>
        ),
      },
    ],
  },
];

const total = groups.reduce((sum, group) => sum + group.steps.length, 0);

/** The rest of what there is to try, each with its docs page. */
const more: Array<[string, string]> = [
  ["Add and delete rows", "/docs/rows"],
  ["Find and replace", "/docs/sorting-filtering#find-and-replace"],
  ["Select rows", "/docs/row-selection"],
  ["Pages", "/docs/pagination"],
  ["Dates, money and links", "/docs/cell-types"],
  ["Resize columns", "/docs/columns#widths"],
  ["Select and checkbox cells", "/docs/choice-editors"],
  ["Touch", "/docs/accessibility#touch"],
  ["CSV", "/docs/csv"],
  ["Virtual rows", "/docs/sizing#rows"],
  ["Settings as props", "/docs/api#props"],
  ["Async checks", "/docs/async-validation"],
];

function Title({ number, title, done }: { number: number; title: string; done: boolean }) {
  return (
    <span className="flex items-start gap-2">
      <span
        data-done={done || undefined}
        className="mt-0.5 grid size-5 shrink-0 place-items-center border-[1.5px] border-primary transition-colors data-done:bg-primary motion-reduce:transition-none"
      >
        {done ? <LineIcon name="active" className="text-primary-foreground" /> : null}
        <span className="sr-only">{done ? "Done:" : "To do:"}</span>
      </span>
      <span>
        {number}. {title}
      </span>
    </span>
  );
}

/**
 * Twelve things to do on the grid above, in four tabs. Without JavaScript the four
 * groups are all shown, one under another.
 */
export function HowToPlay() {
  const done = useDoneSteps();
  const [current, setCurrent] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = groups.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setCurrent(next);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <section
      aria-labelledby="play-heading"
      className="site-enter site-enter-delay-2 flex flex-col gap-4 rounded-lg bg-card p-5 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 id="play-heading" className="text-2xl font-semibold tracking-[-0.03em]">
            How to play
          </h2>
          <p role="status" className="text-sm text-muted-foreground">
            {done.size} of {total} done
          </p>
        </div>
        {hydrated ? (
          <div
            role="tablist"
            aria-labelledby="play-heading"
            onKeyDown={handleKey}
            className="grid w-full grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:w-auto sm:grid-cols-4"
          >
            {groups.map((group, index) => (
              <button
                key={group.id}
                type="button"
                role="tab"
                id={`play-tab-${group.id}`}
                aria-controls={`play-panel-${group.id}`}
                aria-selected={index === current}
                tabIndex={index === current ? 0 : -1}
                onClick={() => setCurrent(index)}
                className={cn(
                  "h-11 cursor-pointer px-5 text-sm font-medium focus-visible:-outline-offset-2 sm:h-10",
                  index === current
                    ? "bg-[color-mix(in_oklab,var(--primary)_14%,var(--card))] font-semibold text-link"
                    : "bg-card hover:bg-secondary",
                )}
              >
                {group.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {groups.map((group, index) => (
        <div
          key={group.id}
          id={`play-panel-${group.id}`}
          role={hydrated ? "tabpanel" : undefined}
          aria-labelledby={hydrated ? `play-tab-${group.id}` : undefined}
          hidden={hydrated && index !== current}
        >
          <h3 className={hydrated ? "sr-only" : "mb-2 font-semibold"}>{group.label}</h3>
          <PictureList
            ordered
            items={group.steps.map((step, at) => ({
              title: <Title number={at + 1} title={step.title} done={done.has(step.id)} />,
              caption: step.text,
              art: step.art,
            }))}
          />
        </div>
      ))}

      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm">
        <span className="text-muted-foreground">Also try:</span>
        {more.map(([label, href]) => (
          <Link key={href} href={href} className="font-medium text-link underline">
            {label}
          </Link>
        ))}
      </p>
    </section>
  );
}
