import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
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
import { DemoTabs } from "@/components/docs/demo-tabs";
import { heightSwitchCode, loadingCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Size and scrolling",
  description:
    "Set the height of a Gridly grid, and how rows are virtualized, measured and rendered on the server.",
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
    <DocsPage
      title="Size and scrolling"
      lead="The grid scrolls inside its own box, and you choose its height."
    >
      <DocsSection title="Try it">
        <DemoCaption>Choose a height. The grid mounts as many rows as fit, plus a few.</DemoCaption>
        <DemoTabs
          label="Grid height"
          title="people.tsx"
          code={heightSwitchCode}
        >
          <SizingDemo />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Height">
        <PictureList columns={2} items={heightPictures} />
        <CodeBlock title="height.tsx" code={heightCode} />
        <p>
          Width follows the parent. <Link href="/docs/columns">Columns</Link> that do not fit scroll
          sideways.
        </p>
      </DocsSection>

      <DocsSection title="Rows">
        <PictureList items={rowPictures} />
        <p>
          Sorting, filtering, selection, paste and undo still use all rows. Mounted rows are
          measured, so they may be higher than <code>rowHeight</code>; a close value keeps the
          scrollbar steady.
        </p>
        <CodeBlock title="rows.tsx" code={rowsCode} />
        <p>
          <strong>The browser&apos;s own search sees only mounted rows.</strong> The grid&apos;s{" "}
          <Link href="/docs/sorting-filtering#find-and-replace">find bar</Link> searches all of them.
        </p>
        <p>
          Columns are virtualized too in <Link href="/docs/columns#wide-grids">wide grids</Link>.
          Timings with 10,000 rows are on the <Link href="/docs/performance">Performance</Link> page.
          Too many rows to load at once? See <Link href="/docs/server-data">Server data</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Loading and empty">
        <p>
          While <code>loading</code> is <code>true</code> and there is no data, the grid shows grey
          placeholder rows. <code>emptyState</code> is what an empty grid shows.
        </p>
        <DemoTabs
          label="Loading and empty"
          title="orders.tsx"
          code={loadingCode}
        >
          <LoadingDemo />
        </DemoTabs>
        <p>
          With data on screen, the rows stay while you load again. Pass <code>loading={"{false}"}</code>{" "}
          when you are done, so screen readers hear both. When filters hide every row, the grid says
          &quot;No matching rows&quot; instead.
        </p>
      </DocsSection>

      <DocsSection title="Server rendering">
        <PictureList ordered items={serverSteps} />
        <p>
          Pass the same <code>data</code> and <code>columns</code> on both sides, or React reports a
          mismatch. In Next.js, define columns in a <code>&quot;use client&quot;</code> file: they
          hold functions, which a Server Component cannot pass on.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
