import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoSwitch } from "@/components/docs/demo-switch";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import {
  PercentHeight,
  PixelHeight,
  RowWindow,
  SaveBar,
  Server,
  ViewportHeight,
} from "@/components/docs/sizing-drawings";
import { LoadingDemo } from "@/components/demos/loading-demo";
import { SizingDemo } from "@/components/demos/sizing-demo";
import { heightSwitchCode, loadingCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Size and scrolling",
  description:
    "Set the height of a grid, and how rows are virtualized, loaded and rendered on the server.",
};

const heightCode = `<div style={{ height: "calc(100dvh - 4rem)" }}>
  <Grid {...props} actions={false} height="100%" />
</div>`;

const rowsCode = `<Grid
  {...props}
  rowHeight={44} // estimate before a row is measured, default 35
  overscan={10} // extra rows above and below, default 5
/>`;

const heightPictures = [
  {
    title: "Pixels",
    caption: (
      <>
        <code>{"height={320}"}</code>. The default is 400.
      </>
    ),
    art: <PixelHeight />,
  },
  {
    title: "Any CSS length",
    caption: (
      <>
        <code>&quot;60vh&quot;</code> is 60% of the window.
      </>
    ),
    art: <ViewportHeight />,
  },
  {
    title: "A percentage",
    caption: (
      <>
        <code>&quot;100%&quot;</code> needs a parent with a definite height.
      </>
    ),
    art: <PercentHeight />,
  },
  {
    title: "Not the Save bar",
    caption: (
      <>
        The Save bar and error list of a <Link href="/docs/forms">form</Link> need extra space.
      </>
    ),
    art: <SaveBar />,
  },
];

const rowPictures = [
  {
    title: "Only visible rows",
    caption: (
      <>
        Rows in view are mounted, plus <code>overscan</code> on each side.
      </>
    ),
    wide: true,
    art: <RowWindow />,
  },
];

const names: GridSketchProps["columns"] = [{ label: "Name", width: 72 }];

const people = ["Ada", "Bo", "Cy", "Di", "Eve", "Fay"].map((person) => [person]);

const serverSteps = [
  {
    title: "1. Server renders",
    caption: "It cannot measure, so it uses a numeric height, or 400 px.",
    art: (
      <div className="flex flex-col items-center gap-3">
        <Server />
        <GridSketch columns={names} rows={people.slice(0, 3)} />
      </div>
    ),
  },
  {
    title: "2. Browser corrects",
    caption: "It hydrates, measures and fits the rows.",
    art: <GridSketch columns={names} rows={people} />,
  },
  {
    title: "3. Ready to use",
    caption: "Editing, selection and clipboard start after hydration.",
    art: (
      <GridSketch
        columns={names}
        rows={people.map(([person], row) =>
          row === 1
            ? [{ text: person!, mark: ["active" as const, "selected" as const] }]
            : [person!],
        )}
        pointer={[1, 0, 0.7, 0.55]}
      />
    ),
  },
];

export default function SizingDocsPage() {
  return (
    <DocsPage title="Size and scrolling" lead="The grid scrolls inside its own box, and you choose its height.">
      <TopDemo hint="Choose a height, or see the grid while it waits for rows.">
        <DemoSwitch
          label="Example"
          examples={[
            {
              name: "Height",
              demo: (
                <DemoTabs label="Grid height" title="people.tsx" code={heightSwitchCode}>
                  <SizingDemo />
                </DemoTabs>
              ),
            },
            {
              name: "Loading and empty",
              demo: (
                <DemoTabs label="Loading and empty" title="orders.tsx" code={loadingCode}>
                  <LoadingDemo />
                </DemoTabs>
              ),
            },
          ]}
        />
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Pass <code>height</code>. Without it the grid is 400 px high.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Height">
        <p>
          A number is pixels, text is any CSS length. Columns that do not fit scroll sideways.
        </p>
        <PictureList columns={2} items={heightPictures} />
        <CodeBlock title="height.tsx" code={heightCode} />
      </DocsSection>

      <DocsSection title="Rows">
        <p>
          Sorting, filtering, selection, paste and undo use all rows, though only those in view are
          drawn. A <code>rowHeight</code> close to the real one keeps the scrollbar steady.
        </p>
        <PictureList items={rowPictures} />
        <CodeBlock title="rows.tsx" code={rowsCode} />
      </DocsSection>

      <DocsSection title="Long sorts and pastes">
        <p>
          Large tables stay responsive. A sort or paste that lasts more than 300 ms shows what is
          going on, with Cancel.
        </p>
        <DocsTable
          head={["Work", "What happens"]}
          rows={[
            [
              "Sort of 50,000 rows or more",
              "Runs in slices. The old order stays until the new one is ready. Cancel keeps it.",
            ],
            [
              "Paste of 20,000 cells or more",
              "Shows a percentage. Cancel or Escape changes nothing. onDataChange is called after the paste event.",
            ],
          ]}
        />
      </DocsSection>

      <DocsSection title="Loading and empty">
        <p>
          While <code>loading</code> is <code>true</code> and there is no data, grey placeholder rows
          show. <code>emptyState</code> is what an empty grid shows.
        </p>
      </DocsSection>

      <DocsSection title="Server rendering">
        <p>Pass the same data and columns on both sides, or React reports a mismatch.</p>
        <PictureList ordered items={serverSteps} />
      </DocsSection>

      <Options
        rows={[
          ["height", 'Number in px, or a CSS length such as "60vh" or "100%".', "400"],
          ["rowHeight", "Row height used before a row is measured.", "35"],
          ["overscan", "Rows drawn above and below the view.", "5"],
          ["columnOverscan", <>Columns drawn beside the view in <Link href="/docs/columns#wide-grids">wide grids</Link>.</>, "3"],
          ["loading", "Placeholder rows while there is no data.", "Off"],
          ["emptyState", "Shown when data is empty and nothing loads.", "None"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: 'Why does height="100%" not work?',
            answer:
              "The parent needs a definite height. A form's Save bar and error list need extra space.",
          },
          {
            question: "Does the browser's search find every row?",
            answer: (
              <>
                No, only drawn rows. The <Link href="/docs/find">find bar</Link> searches all of
                them.
              </>
            ),
          },
          {
            question: "How fast is it with many rows?",
            answer: (
              <>
                See <Link href="/docs/performance">Performance</Link>. Too many to load at once? Use{" "}
                <Link href="/docs/server-data">Server data</Link>.
              </>
            ),
          },
          {
            question: "What does the grid show while loading again?",
            answer: (
              <>
                With data on screen the rows stay. Pass <code>loading={"{false}"}</code> when done, so
                screen readers hear both. When filters hide every row it says &quot;No matching
                rows&quot;.
              </>
            ),
          },
          {
            question: "What matters in Next.js?",
            answer: (
              <>
                Define columns in a <code>&quot;use client&quot;</code> file: they hold functions,
                which a Server Component cannot pass on.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
