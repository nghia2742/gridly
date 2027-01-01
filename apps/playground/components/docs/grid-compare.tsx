"use client";

import { useState } from "react";
import {
  featureGroups,
  markOf,
  noteOf,
  rivals,
  type Cell,
  type Mark,
  type RivalId,
} from "@/components/docs/grid-compare-data";
import { cn } from "@/lib/utils";

const marks: Record<Mark, { label: string; path: string; color: string }> = {
  yes: { label: "Yes", path: "M6.8 12.4l3.6 3.6 7-7.8", color: "text-(--compare-yes)" },
  no: { label: "No", path: "M8 8l8 8M16 8l-8 8", color: "text-(--compare-no)" },
  partly: { label: "Partly", path: "M7 12h10", color: "text-(--compare-partly)" },
  unknown: {
    label: "Unknown",
    path: "M9.3 9.4a2.8 2.8 0 1 1 4 2.6c-.9.5-1.3 1-1.3 1.9M12 17v.2",
    color: "text-muted-foreground",
  },
};

/** Where a mark stands: the two compared columns draw it solid, the others as a bare line. */
type Tone = "gridly" | "rival" | "other" | "key";

function MarkIcon({ mark, tone, decorative }: { mark: Mark; tone: Tone; decorative?: boolean }) {
  const { label, path, color } = marks[mark];
  const solid = tone !== "other";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      className={cn(
        "shrink-0",
        tone === "key" ? "size-4" : tone === "other" ? "mx-auto size-5" : "mx-auto size-7",
        color,
        // On the dark Gridly column the usual green and red are too faint.
        tone === "gridly" && mark === "yes" && "text-(--compare-yes-on)",
        tone === "gridly" && mark === "no" && "text-(--compare-no-on)",
        // A solid amber square with a dark dash reads better than a brown one.
        (tone === "rival" || tone === "key") &&
          mark === "partly" &&
          "text-[#e0a526] [&_path]:stroke-[#2b1f00]",
      )}
    >
      {solid && <rect width="24" height="24" rx="6" fill="currentColor" />}
      <path
        d={path}
        stroke={
          solid ? (tone === "gridly" ? "var(--brand)" : "var(--card)") : "currentColor"
        }
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const line = "border-b border-border";
const gridlyColumn =
  "border-b border-b-[color-mix(in_srgb,var(--brand),#fff_14%)] bg-brand text-brand-foreground";
const rivalColumn = cn(line, "bg-[color-mix(in_oklab,var(--primary)_9%,var(--card))]");
/** Only Gridly and the picked library fit in a narrow page. */
const otherColumn = "@max-[860px]:hidden";

function MarkCell({ cell, tone, last }: { cell: Cell; tone: Tone; last?: boolean }) {
  const note = noteOf(cell);
  return (
    <td
      className={cn(
        "h-13 px-1 py-[9px] text-center align-middle",
        tone === "gridly" ? gridlyColumn : tone === "rival" ? rivalColumn : [line, otherColumn],
        // The fill handle of the Gridly column, drawn as a selected range.
        last &&
          "relative after:absolute after:-right-[5px] after:-bottom-[5px] after:size-[11px] after:border-2 after:border-card after:bg-primary",
      )}
    >
      <MarkIcon mark={markOf(cell)} tone={tone} />
      {note && (
        <small className="mt-0.5 block text-[13px] leading-4 whitespace-nowrap text-muted-foreground">
          {note}
        </small>
      )}
    </td>
  );
}

function Key({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex flex-wrap", className)}>
      {(["yes", "partly", "no"] as const).map((mark) => (
        <span key={mark} className="flex items-center gap-[5px]">
          <MarkIcon mark={mark} tone="key" decorative />
          {marks[mark].label}
        </span>
      ))}
    </div>
  );
}

/** Where a long name may break in a narrow column. */
const breaks: Record<string, [string, string]> = {
  "react-datasheet-grid": ["react-", "datasheet-grid"],
  Handsontable: ["Handson", "table"],
};
const breakable = (name: string) => {
  const parts = breaks[name];
  return parts ? (
    <>
      {parts[0]}
      <wbr />
      {parts[1]}
    </>
  ) : (
    name
  );
};

const headCell =
  "sticky top-(--header-height) z-3 h-15 bg-card px-1 py-3 text-center align-middle font-medium shadow-[0_-24px_0_var(--card)] max-md:top-[calc(var(--header-height)+48px)]";
// The columns of the fixed table layout; the first one takes what is left.
const gridlyWidth = "w-[124px] @max-[561px]:w-[76px] @max-[860px]:w-[112px]";
const rivalWidth = "w-[132px] @max-[561px]:w-[98px] @max-[860px]:w-[124px]";

export function GridCompare() {
  const [rivalId, setRivalId] = useState<RivalId>("gridcn");
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const rival = rivals.find(({ id }) => id === rivalId)!;
  const others = rivals.filter(({ id }) => id !== rivalId);
  const groups = featureGroups
    .map(({ title, features }) => ({
      title,
      features: features.filter(
        ({ cells }) => !onlyDifferences || markOf(cells.gridly) !== markOf(cells[rivalId]),
      ),
    }))
    .filter(({ features }) => features.length > 0);

  return (
    <>
      <h1
        className={cn(
          "text-[clamp(2.35rem,6.3cqw,4.5rem)] leading-[1.04] font-bold tracking-[-0.045em] text-balance",
          // The long names would not fit a phone at the usual size.
          rival.name.length > 16 && "@max-[561px]:text-[min(2.35rem,8.7cqw)]",
        )}
      >
        Gridly or{" "}
        <span className="whitespace-nowrap">
          <span className="relative inline-block bg-[color-mix(in_oklab,var(--primary)_13%,var(--card))] px-[.14em] pb-[.06em] text-primary outline-[.045em] -outline-offset-[.045em] outline-primary outline-solid after:absolute after:-right-[.07em] after:-bottom-[.07em] after:size-[.16em] after:border-[.03em] after:border-card after:bg-primary">
            <span key={rival.id} className="headline-cell-word">
              {rival.name}
            </span>
          </span>
          ?
        </span>
      </h1>

      <fieldset className="mt-7 flex flex-wrap gap-2">
        <legend className="pb-2.5 text-muted-foreground">Which one are you looking at?</legend>
        {rivals.map(({ id, name }) => (
          <label key={id} className="relative cursor-pointer">
            <input
              type="radio"
              name="compare-rival"
              checked={id === rivalId}
              onChange={() => setRivalId(id)}
              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <span className="flex min-h-11 items-center rounded-lg bg-secondary px-4 text-[15px] font-medium transition-colors duration-150 peer-checked:bg-foreground peer-checked:text-card peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-not-checked:peer-hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_8%)] @max-[561px]:px-[13px]">
              {name}
            </span>
          </label>
        ))}
      </fieldset>

      <dl aria-live="polite" className="mt-8 grid grid-cols-2 gap-2 @max-[561px]:grid-cols-1">
        {[
          { term: "Choose Gridly when", reason: rival.chooseGridly, tone: "bg-brand text-brand-foreground" },
          { term: `Choose ${rival.name} when`, reason: rival.chooseIt, tone: "bg-secondary" },
        ].map(({ term, reason, tone }, index) => (
          <div key={index} className={cn("rounded-lg px-6 pt-[22px] pb-[26px]", tone)}>
            <dt className="text-[15px] opacity-86">{term}</dt>
            <dd className="mt-2 text-[clamp(1.15rem,2.1cqw,1.45rem)] leading-[1.3] font-semibold tracking-[-0.02em] text-pretty">
              {reason}
            </dd>
          </div>
        ))}
      </dl>

      <section id="feature-by-feature" className="scroll-mt-19 md:scroll-mt-8">
        {/* Above the shadow of the sticky header, which would cover it at rest. */}
        <div className="relative z-4 mt-14 mb-1.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 @max-[561px]:mt-11">
          <h2 id="compare-features" className="text-2xl leading-[1.2] font-semibold tracking-[-0.02em]">
            Feature by feature
          </h2>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]">
            <input
              type="checkbox"
              checked={onlyDifferences}
              onChange={(event) => setOnlyDifferences(event.target.checked)}
              className="size-[18px] accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            Show only differences
          </label>
        </div>
        <Key className="relative z-4 hidden gap-4 text-[14px] text-muted-foreground @max-[561px]:flex" />

        <table
          aria-labelledby="compare-features"
          className="w-full table-fixed border-separate border-spacing-0"
        >
          <thead className="text-sm leading-[17px]">
            <tr>
              <th scope="col" className={cn(headCell, "pl-0 text-left text-[13px] text-muted-foreground")}>
                <span className="sr-only">Feature</span>
                <Key className="gap-3.5 @max-[561px]:hidden" />
              </th>
              <th
                scope="col"
                className={cn(headCell, gridlyWidth, "rounded-t-lg bg-brand text-[17px] font-semibold text-brand-foreground @max-[561px]:text-[15px]")}
              >
                Gridly
              </th>
              <th
                scope="col"
                className={cn(headCell, rivalWidth, "rounded-t-lg bg-[color-mix(in_oklab,var(--primary)_9%,var(--card))] text-[15px] font-semibold @max-[561px]:text-sm @max-[561px]:wrap-anywhere")}
              >
                {breakable(rival.name)}
              </th>
              {others.map(({ id, name }) => (
                <th
                  key={id}
                  scope="col"
                  // Shares what the fixed columns leave, between 82px and 108px.
                  className={cn(headCell, otherColumn, "w-[clamp(82px,calc((100cqw-456px)/5),108px)] text-muted-foreground")}
                >
                  {breakable(name)}
                </th>
              ))}
            </tr>
          </thead>
          {groups.map(({ title, features }, groupIndex) => (
            <tbody key={title}>
              <tr>
                <th
                  scope="rowgroup"
                  className={cn(line, "pt-[30px] pr-3.5 pb-3 text-left align-middle text-[18px] font-semibold tracking-[-0.015em]")}
                >
                  {title}
                </th>
                <td className={gridlyColumn} />
                <td className={rivalColumn} />
                {others.map(({ id }) => (
                  <td key={id} className={cn(line, otherColumn)} />
                ))}
              </tr>
              {features.map(({ name, cells }, index) => (
                <tr key={name}>
                    <th scope="row" className={cn(line, "py-3 pr-3.5 text-left align-middle font-medium")}>
                      {name}
                    </th>
                    <MarkCell
                      cell={cells.gridly}
                      tone="gridly"
                      last={groupIndex === groups.length - 1 && index === features.length - 1}
                    />
                    <MarkCell cell={cells[rivalId]} tone="rival" />
                    {others.map(({ id }) => (
                      <MarkCell key={id} cell={cells[id]} tone="other" />
                    ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </section>
    </>
  );
}
