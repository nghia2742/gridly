import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { namedDirectoryCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Accessibility",
  description:
    "Name a grid for screen readers, use it by touch, and type into it with an input method.",
};

const nameCode = `// A name only screen readers get:
<Grid {...props} aria-label="Team members" />

// Or point at a heading that is already on the page:
<h2 id="members-title">Team members</h2>
<Grid {...props} aria-labelledby="members-title" />`;

const nameTeam: GridSketchProps["columns"] = [{ label: "Name" }, { label: "Team" }];

const active = (text: string): SketchCell => ({ text, mark: ["active", "selected"] });

const people = [
  ["Ada", "Data"],
  ["Bo", "Ops"],
  ["Cy", "Web"],
];

/** The three rows with one cell replaced. */
const withCell = (row: number, column: number, cell: SketchCell): SketchCell[][] =>
  people.map((cells, at) =>
    cells.map((value, index) => (at === row && index === column ? cell : value)),
  );

/** A drawing with the name of an attribute under it. */
function Marked({ attribute, ...sketch }: GridSketchProps & { attribute: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <GridSketch {...sketch} />
      <code className="text-sm">{attribute}</code>
    </div>
  );
}

const namePicture = [
  {
    title: "Heading names it",
    caption: "Or use aria-label for a name only screen readers get.",
    wide: true,
    art: (
      <div className="flex items-stretch gap-2">
        {/* The line from the heading to the grid it names. */}
        <svg
          width="20"
          height="104"
          viewBox="0 0 20 104"
          fill="none"
          className="mt-2.5 stroke-primary"
        >
          <path d="M20 1H2v80h16M13 76l5 5-5 5" strokeWidth="2" />
        </svg>
        <div className="flex flex-col gap-2">
          <strong className="text-base leading-6">Team members</strong>
          <GridSketch columns={nameTeam} rows={people} />
        </div>
      </div>
    ),
  },
];

const readerPictures = [
  {
    title: "Sorted header",
    caption: "Its direction is announced.",
    art: (
      <Marked
        attribute="aria-sort"
        columns={[{ label: "Name", sort: "asc" }, { label: "Team" }]}
        rows={people}
      />
    ),
  },
  {
    title: "Selected cell",
    caption: "It is announced as selected.",
    art: (
      <Marked attribute="aria-selected" columns={nameTeam} rows={withCell(1, 1, active("Ops"))} />
    ),
  },
  {
    title: "Invalid cell",
    caption: "Its message is read while the cell is active.",
    art: (
      <Marked
        attribute="aria-invalid"
        columns={nameTeam}
        rows={withCell(1, 0, { text: "B", mark: ["invalid", "changed", "active"] })}
      />
    ),
  },
];

const touchPictures = [
  {
    title: "Tap",
    caption: "Selects a cell. Read-only cells never open an editor.",
    art: <GridSketch columns={nameTeam} rows={withCell(1, 1, active("Ops"))} touch={[1, 1, 0.7]} />,
  },
  {
    title: "Tap again",
    caption: "The editor opens, as with a double-tap. A checkbox toggles.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={withCell(1, 1, { text: "Ops", mark: "editing" })}
        touch={[1, 1, 0.75]}
      />
    ),
  },
  {
    title: "Swipe",
    caption: "Scrolls, without selecting.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[...people, ["Di", "QA"]]}
        arrow={{ from: [3, 1, 0.8], to: [0, 1, 0.8] }}
        touch={[3, 1, 0.8]}
      />
    ),
  },
  {
    title: "Hold, then drag",
    caption: "Selects a range. The grid scrolls near an edge.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          ["Ada", active("Data")],
          ["Bo", { text: "Ops", mark: "selected" }],
          ["Cy", { text: "Web", mark: "selected" }],
        ]}
        arrow={{ from: [0, 1, 0.75], to: [2, 1, 0.75] }}
        touch={[2, 1, 0.75, 0.75]}
      />
    ),
  },
  {
    title: "Drag the handle",
    caption: "Fills cells, as with a mouse.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          ["Ada", active("Data")],
          ["Bo", { text: "Ops", mark: "target" }],
          ["Cy", { text: "Web", mark: "target" }],
        ]}
        handle={[0, 1]}
        touch={[2, 1, 0.9, 0.7]}
      />
    ),
  },
  {
    title: "Drag an edge",
    caption: "On a header, resizes the column.",
    art: (
      <GridSketch
        columns={[{ label: "Name" }, { label: "Team", align: "right" }]}
        rows={people}
        resize={0}
        touch={[-1, 0, 1, 0.95]}
      />
    ),
  },
];

const composeSteps = [
  {
    title: "1. Just type",
    caption: "The editor opens. Telex, Japanese and Chinese work.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={withCell(1, 0, { text: "Việt", mark: ["editing", "composing"] })}
      />
    ),
  },
  {
    title: "2. First Enter",
    caption: "Confirms the composed text. Nothing is saved.",
    art: <GridSketch columns={nameTeam} rows={withCell(1, 0, { text: "Việt", mark: "editing" })} />,
  },
  {
    title: "3. Next Enter",
    caption: "Saves the cell.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={withCell(1, 0, { text: "Việt", mark: "changed" }).map((cells, row) =>
          row === 2 ? [{ text: "Cy", mark: "active" as const }, cells[1]!] : cells,
        )}
      />
    ),
  },
];

export default function AccessibilityDocsPage() {
  return (
    <DocsPage title="Accessibility" lead="The grid works with a keyboard, a screen reader and a finger. You add its name.">
      <TopDemo
        hint={
          <>
            Tap a cell, then tap it again to edit. Or press <Keys>Tab</Keys> and use the arrow keys.
          </>
        }
      >
        <DemoTabs label="Member directory" title="directory.tsx" code={namedDirectoryCode}>
          <DirectoryGridDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                <strong>Name every grid</strong> with <code>aria-label</code> or{" "}
                <code>aria-labelledby</code>. Gridly adds no default name.
              </>
            ),
            code: <CodeBlock title="named-grid.tsx" code={nameCode} />,
          },
        ]}
      />

      <DocsSection title="Name the grid">
        <p>
          A name lets screen readers tell grids apart. <code>aria-labelledby</code> wins over{" "}
          <code>aria-label</code>.
        </p>
        <PictureList items={namePicture} />
      </DocsSection>

      <DocsSection title="What screen readers get">
        <p>
          A <code>grid</code> with real row positions and counts. Changed and invalid cells differ by
          shape, not only color.
        </p>
        <PictureList items={readerPictures} />
      </DocsSection>

      <DocsSection title="Touch">
        <p>
          With the stylesheet, touch screens get rows at least 44 px high.{" "}
          <strong>Headers cannot be dragged by touch:</strong> move columns from the{" "}
          <Link href="/docs/columns#order">column menu</Link>.
        </p>
        <PictureList items={touchPictures} />
      </DocsSection>

      <DocsSection title="Input methods">
        <p>
          Telex, Japanese and Chinese input work. <Keys>Escape</Keys> cancels only the composition.
        </p>
        <PictureList ordered items={composeSteps} />
      </DocsSection>

      <DocsSection title="What is not tested">
        <p>
          Touch and composition are tested with Chromium&apos;s emulation, not with real phones,
          tablets or input methods. No screen reader is part of the automated tests. Please open an
          issue with your device, system and browser if something fails.
        </p>
      </DocsSection>

      <Options
        rows={[
          ["aria-label", "A name only screen readers get.", "None"],
          ["aria-labelledby", "The ID of an element that names the grid. Wins over aria-label.", "None"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What exactly is announced?",
            answer: (
              <DocsTable
                head={["Part", "What they get"]}
                rows={[
                  ["Table", <><code>grid</code> with the full row and column counts.</>],
                  ["Row", "Its real position, although only visible rows are in the page."],
                  ["Selected cell", <code key="selected">aria-selected</code>],
                  ["Sorted header", <code key="sort">aria-sort</code>],
                  ["Invalid cell", <><code>aria-invalid</code>, and its message while the cell is active.</>],
                  ["Cell being checked on a server", <code key="busy">aria-busy</code>],
                  ["Error counts and clipboard problems", "An announcement."],
                  ["Error list entry", "A button that moves focus to its cell."],
                  [
                    <Keys key="tab">Tab</Keys>,
                    <>
                      One tab stop among the cells. See <Link href="/docs/keyboard">all keys</Link>.
                    </>,
                  ],
                ]}
              />
            ),
          },
          {
            question: "Who handles my own cells and editors?",
            answer: (
              <>
                In your <Link href="/docs/custom-cells">cells and editors</Link>, labels and focus are
                up to you.
              </>
            ),
          },
          {
            question: "Are the colors readable?",
            answer: (
              <>
                Default colors stay readable in{" "}
                <Link href="/docs/theming#light-and-dark-mode">light and dark mode</Link>.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
