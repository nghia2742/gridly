"use client";

import Link from "next/link";
import { useState } from "react";
import { Grid, type CellAddress, type GridColumnDef } from "@gridly/react";

type Ability = {
  id: string;
  verb: string;
  how: string;
  score: number | null;
  guide: { href: string; label: string };
};

const editing = { href: "/docs/editing", label: "Editing & validation" };
const clipboard = { href: "/docs/selection-clipboard", label: "Selection & clipboard" };
const fillUndo = { href: "/docs/fill-undo", label: "Fill & undo" };
const sorting = { href: "/docs/sorting-filtering", label: "Sorting & filtering" };
const columnsGuide = { href: "/docs/columns", label: "Columns" };

const abilities: Ability[] = [
  { verb: "edit", how: "Double-click a score, or press F2", guide: editing },
  { verb: "fill", how: "Give a score, then drag its corner down", guide: fillUndo },
  { verb: "undo", how: "Press Ctrl+Z, one step per action", guide: fillUndo },
  { verb: "paste into", how: "Press Ctrl+V with spreadsheet cells copied", guide: clipboard },
  { verb: "copy from", how: "Drag over a few cells, then press Ctrl+C", guide: clipboard },
  { verb: "sort", how: "Click a column header", guide: sorting },
  { verb: "filter", how: "Open a column menu and type", guide: sorting },
  { verb: "resize", how: "Drag the edge of a header", guide: columnsGuide },
  { verb: "reorder", how: "Drag a header to its new place", guide: columnsGuide },
  {
    verb: "theme",
    how: "Set a few CSS variables, or go dark",
    guide: { href: "/docs/theming", label: "Theming" },
  },
].map((ability) => ({ ...ability, id: ability.verb, score: null }));

const MAX_SCORE = 5;

function ScoreCell({ value }: { value: unknown }) {
  // A cut leaves an empty text.
  const score = typeof value === "number" ? value : null;
  return (
    <span className="flex h-5 items-center gap-1">
      <span className="sr-only">{score === null ? "Not scored" : `${score} of ${MAX_SCORE}`}</span>
      {Array.from({ length: MAX_SCORE }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={`size-3 rounded-[2px] ${index < (score ?? 0) ? "bg-primary" : "bg-foreground/15"}`}
        />
      ))}
    </span>
  );
}

const columns: GridColumnDef<Ability>[] = [
  {
    id: "verb",
    header: "You can",
    width: 150,
    filterable: true,
    cell: ({ value }) => <span className="font-semibold">{String(value)}</span>,
  },
  { id: "how", header: "How", width: 330, filterable: true },
  {
    id: "score",
    header: "Your score",
    width: 150,
    editable: true,
    editor: "number",
    validate: (value) =>
      value === null ||
      (Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_SCORE)
        ? null
        : `Score from 1 to ${MAX_SCORE}`,
    cell: ({ value }) => <ScoreCell value={value} />,
  },
  {
    id: "guide",
    header: "Guide",
    width: 200,
    sortable: false,
    cell: ({ row }) => (
      <Link
        href={row.guide.href}
        className="font-medium text-link underline underline-offset-2 hover:no-underline"
      >
        {row.guide.label}
      </Link>
    ),
  },
];

const firstVerb = { rowId: "edit", columnId: "verb" };
const firstVerbSelected = [
  {
    anchorRowId: "edit",
    anchorColumnId: "verb",
    focusRowId: "edit",
    focusColumnId: "verb",
  },
];

export function HomeHero() {
  const [rows, setRows] = useState(abilities);
  const [activeCell, setActiveCell] = useState<CellAddress | null>(firstVerb);
  // Escape clears the active cell; the headline then keeps the last row.
  const [headlineRowId, setHeadlineRowId] = useState("edit");
  const headlineRow = rows.find((row) => row.id === headlineRowId);

  return (
    <section
      aria-label="Gridly overview"
      className="cell-corner overflow-x-clip rounded-lg [--cell-opacity:0.16] bg-hero p-2 text-hero-foreground sm:p-3"
    >
      <div className="px-1 pt-7 pb-8 sm:px-2 lg:pt-10">
        <h1 className="site-enter text-[10vw] sm:text-[clamp(3.25rem,8.6vw,7.75rem)] leading-[1.08] font-bold tracking-[-0.05em]">
          <span className="block">A React grid</span>{" "}
          <span className="block whitespace-nowrap">
            you can{" "}
            <span className="headline-cell">
              <span key={headlineRowId} className="headline-cell-word">
                {headlineRow?.verb}
              </span>
            </span>
          </span>
        </h1>
        <div className="site-enter site-enter-delay-1 mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <p className="max-w-[46ch] text-lg text-pretty leading-normal">
            It works like a spreadsheet and checks every value before your data changes. Click a row
            to see what it does, then try it on the scores.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/docs"
              className="inline-flex min-h-12 items-center rounded-lg bg-primary-foreground px-5 text-base font-semibold text-primary transition-colors hover:bg-primary-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground active:translate-y-px"
            >
              Get started
            </Link>
            <Link
              href="/playground"
              className="rounded-sm text-base font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hero-foreground"
            >
              Try 10,000 rows
            </Link>
          </div>
        </div>
      </div>
      <div
        data-ui
        className="site-enter site-enter-delay-2 site-ui-fragment min-w-0 bg-(--gridly-color-bg)"
      >
        <Grid
          data={rows}
          columns={columns}
          getRowId={(row) => row.id}
          onDataChange={setRows}
          activeCell={activeCell}
          onActiveCellChange={(cell) => {
            setActiveCell(cell);
            if (cell !== null) setHeadlineRowId(cell.rowId);
          }}
          defaultCellSelection={firstVerbSelected}
          className="demo-grid"
        />
      </div>
    </section>
  );
}
