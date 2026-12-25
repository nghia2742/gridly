"use client";

import Link from "next/link";
import { useState } from "react";
import { Grid, type CellAddress, type GridColumnDef } from "@niano/gridly";
import { Keys } from "@/components/keys";
import { HeroChecklist } from "./hero-checklist";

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

/** The text of a How cell, with its shortcuts drawn as keys. The cell still copies as text. */
function HowCell({ text }: { text: string }) {
  return text
    .split(/(Ctrl\+[A-Z]|F2)/)
    .map((part, index) =>
      index % 2 === 1 ? <Keys key={index}>{part.replace("Ctrl+", "Ctrl/Cmd + ")}</Keys> : part,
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
  {
    id: "how",
    header: "How",
    width: 330,
    filterable: true,
    cell: ({ value }) => <HowCell text={String(value)} />,
  },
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
  const [rows] = useState(abilities);
  const [activeCell, setActiveCell] = useState<CellAddress | null>(firstVerb);
  // Escape clears the active cell; the headline then keeps the last row.
  const [headlineRowId, setHeadlineRowId] = useState("edit");
  const headlineRow = rows.find((row) => row.id === headlineRowId);

  return (
    <section
      aria-label="Gridly overview"
      className="cell-corner overflow-x-clip rounded-lg [--cell-opacity:0.16] bg-hero p-2 text-hero-foreground sm:p-3"
    >
      <div className="px-1 pt-7 pb-8 sm:px-2 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(380px,430px)] lg:items-center lg:gap-x-12 lg:pt-10 xl:gap-x-20">
        {/* On wide screens the headline is sized to its column, so the longest verb still fits beside the clipboard. */}
        <div className="min-w-0 @container">
          <h1 className="site-enter text-[10vw] sm:text-[clamp(3.25rem,8.6vw,7.75rem)] lg:text-[min(7.75rem,11cqi)] leading-[1.08] font-bold tracking-[-0.05em]">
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
          <p className="site-enter site-enter-delay-1 mt-7 max-w-[46ch] text-lg text-pretty leading-normal">
            It works like a spreadsheet and checks every value before your data changes. Click a row
            to see what it does, then try it on the scores.
          </p>
          <div className="site-enter site-enter-delay-1 mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href="/docs" className="hero-cta">
              Get started
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="hero-cta-arrow">
                <path
                  d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <Link href="/playground" className="hero-cta-secondary">
              Try 10,000 rows
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="hero-cta-arrow">
                <path
                  d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
        <HeroChecklist className="site-enter site-enter-delay-2 hidden lg:block" />
      </div>
      <div
        data-ui
        className="site-enter site-enter-delay-2 site-ui-fragment min-w-0 bg-(--gridly-color-bg)"
      >
        <Grid
          data={rows}
          columns={columns}
          getRowId={(row) => row.id}
          actions={false}
          aria-label="Features"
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
