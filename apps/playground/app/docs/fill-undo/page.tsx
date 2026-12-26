import type { Metadata } from "next";
import { type ReactNode } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { FillTour } from "@/components/docs/fill-tour";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { fillCode } from "@/components/demos/demo-code";
import { Kbd } from "@/components/ui/kbd";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Fill and undo",
  description:
    "Drag to fill a range in Gridly, and undo or redo edits, pastes, cuts and fills.",
};

const keyCode = `const [rows, setRows] = useState(initialRows);
const [dataset, setDataset] = useState(0);

function loadRows(next: Member[]) {
  setRows(next);
  // A new key mounts a new grid and form, with an empty undo history.
  setDataset((current) => current + 1);
}

return (
  <Grid
    key={dataset}
    data={rows}
    columns={columns}
    getRowId={(row) => row.id}
    onSubmit={({ data }) => setRows(data)}
  />
);`;

const nameTeam: GridSketchProps["columns"] = [{ label: "Name" }, { label: "Team" }];

const nameScore: GridSketchProps["columns"] = [
  { label: "Name", width: 48 },
  { label: "Score", width: 52, align: "right" },
];

const selected = (text: string): SketchCell => ({ text, mark: "selected" });

const target = (text: string): SketchCell => ({ text, mark: "target" });

const changed = (text: string): SketchCell => ({ text, mark: "changed" });

const readonly = (text: string): SketchCell => ({ text, mark: "readonly" });

const filled = (step: number): SketchCell => ({
  text: "Data",
  mark: ["selected", "changed"],
  step,
});

/** A drawing with a short line under it. */
function Labelled({ label, ...sketch }: GridSketchProps & { label: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <GridSketch {...sketch} />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

const fillPictures = [
  {
    title: "Drag the handle",
    caption: "One cell copies up, down, left or right. One step.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={nameTeam}
            rows={[
              ["Ada", { text: "Data", mark: ["active", "selected"] }],
              ["Bo", target("Ops")],
              ["Cy", target("Web")],
              ["Di", target("QA")],
            ]}
            handle={[0, 1]}
            arrow={{ from: [0, 1, 0.82, 1], to: [3, 1, 0.82, 0.6] }}
            pointer={[3, 1, 0.82, 0.65]}
          />
        }
        after={
          <GridSketch
            columns={nameTeam}
            rows={[
              ["Ada", { text: "Data", mark: ["active", "selected"] }],
              ["Bo", filled(0)],
              ["Cy", filled(1)],
              ["Di", filled(2)],
            ]}
            handle={[3, 1]}
          />
        }
      />
    ),
  },
  {
    title: "Series count on",
    caption: "Two or more numbers with a steady step, or dates.",
    art: (
      <GridSketch
        columns={[{ label: "Name" }, { label: "Round", align: "right" }]}
        rows={[
          ["Ada", selected("1")],
          ["Bo", selected("2")],
          ["Cy", target("3")],
          ["Di", target("4")],
        ]}
        handle={[1, 1]}
        arrow={{ from: [1, 1, 0.3, 1], to: [3, 1, 0.3, 0.7] }}
      />
    ),
  },
  {
    title: "Text repeats",
    caption: "Any other pattern starts again from its first cell.",
    art: (
      <GridSketch
        columns={nameTeam}
        rows={[
          ["Ada", selected("Data")],
          ["Bo", selected("Ops")],
          ["Cy", target("Data")],
          ["Di", target("Ops")],
        ]}
        handle={[1, 1]}
        arrow={{ from: [1, 1, 0.82, 1], to: [3, 1, 0.82, 0.7] }}
      />
    ),
  },
  {
    title: "Invalid is marked",
    caption: "Written anyway, with its reason.",
    art: (
      <GridSketch
        columns={[{ label: "Team" }, { label: "Score", align: "right" }]}
        rows={[
          [selected("Data"), { text: "Data", mark: ["selected", "invalid", "changed"] }],
          ["Ops", "78"],
          ["Web", "88"],
          ["QA", "64"],
        ]}
        handle={[0, 1]}
      />
    ),
  },
  {
    title: "Protected cells stay",
    caption: "Locked cells and filtered-out rows are left alone.",
    art: (
      <GridSketch
        columns={[
          { label: "Team", width: 56 },
          { label: "ID", width: 44 },
          { label: "Role", width: 56 },
        ]}
        rows={[
          [selected("Data"), { text: "7", mark: ["readonly", "selected"] }, selected("Dev")],
          [target("Data"), readonly("8"), target("Dev")],
          [target("Data"), readonly("9"), target("Dev")],
          [target("Data"), readonly("10"), target("Dev")],
        ]}
        handle={[0, 2]}
        arrow={{ from: [0, 2, 0.8, 1], to: [3, 2, 0.8, 0.7] }}
      />
    ),
  },
  {
    title: "Changed your mind?",
    caption: (
      <>
        <Keys>Escape</Keys> cancels the drag.
      </>
    ),
    art: (
      <div className="flex flex-col items-center gap-2">
        <GridSketch
          columns={nameTeam}
          rows={[
            ["Ada", selected("Data")],
            ["Bo", target("Ops")],
            ["Cy", target("Web")],
          ]}
          handle={[0, 1]}
          pointer={[2, 1, 0.7, 0.4]}
        />
        <Kbd className="h-8 px-2.5 text-sm font-semibold">Esc</Kbd>
      </div>
    ),
  },
];

const historySteps = [
  {
    title: "1. Edit",
    caption: "One step.",
    art: (
      <GridSketch
        columns={nameScore}
        rows={[
          ["Ada", { text: "95", mark: ["active", "changed"] }],
          ["Bo", "78"],
          ["Cy", "88"],
        ]}
      />
    ),
  },
  {
    title: "2. Paste",
    caption: "One step. A cut too.",
    art: (
      <GridSketch
        columns={nameScore}
        rows={[
          ["Ada", changed("95")],
          [
            { text: "Eve", mark: ["selected", "changed"] },
            { text: "81", mark: ["selected", "changed"] },
          ],
          ["Cy", "88"],
        ]}
      />
    ),
  },
  {
    title: "3. Fill",
    caption: "One step.",
    art: (
      <GridSketch
        columns={nameScore}
        rows={[
          ["Ada", { text: "95", mark: ["selected", "changed"] }],
          [changed("Eve"), { text: "95", mark: ["selected", "changed"] }],
          ["Cy", { text: "95", mark: ["selected", "changed"] }],
        ]}
        handle={[2, 1]}
      />
    ),
  },
];

const conflictPicture = [
  {
    title: "Your app wins",
    caption: "If your app changed a cell, undo of that step writes nothing.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <Labelled
            label="Your app writes QA"
            columns={nameTeam}
            rows={[
              ["Ada", { text: "QA", mark: "active" }],
              ["Bo", "Ops"],
            ]}
          />
        }
        after={
          <Labelled
            label={
              <>
                Then <Keys>Ctrl/Cmd + Z</Keys>
              </>
            }
            columns={nameTeam}
            rows={[
              ["Ada", { text: "QA", mark: "active" }],
              ["Bo", "Ops"],
            ]}
            error={["Undo unavailable:", "the data has changed"]}
          />
        }
      />
    ),
  },
];

export default function FillUndoDocsPage() {
  return (
    <DocsPage title="Fill and undo" lead="Drag to copy a value or continue a series. Undo with a key.">
      <TopDemo hint="Drag the handle of the selected Team cell down, then press Ctrl/Cmd + Z.">
        <DemoTabs label="Fill and undo" title="members.tsx" code={fillCode}>
          <FillTour />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Make a column <code>editable</code>. The fill handle and undo keys work at once.
              </>
            ),
          },
          {
            text: (
              <>
                For buttons, call <code>form.undo()</code> and <code>form.redo()</code> from{" "}
                <Link href="/docs/forms">your own form</Link>.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Drag to fill">
        <p>
          The handle sits at the bottom right of the selection. Hold <Keys>Ctrl/Cmd</Keys> when you
          let go to swap copy and series.
        </p>
        <PictureList columns={2} items={fillPictures} />
      </DocsSection>

      <DocsSection title="Undo and redo">
        <p>
          <Keys>Ctrl/Cmd + Z</Keys> undoes. <Keys>Ctrl/Cmd + Shift + Z</Keys> or{" "}
          <Keys>Ctrl/Cmd + Y</Keys> redoes. Each edit, paste or fill is one step.
        </p>
        <PictureList ordered items={historySteps} />
      </DocsSection>

      <DocsSection title="When your app changes the data">
        <p>Your value wins. An undo or redo of that step writes nothing, and the step is dropped.</p>
        <PictureList items={conflictPicture} />
      </DocsSection>

      <DocsSection title="Start with an empty history">
        <p>
          New dataset? Change the <code>key</code> of the component that holds the form.
        </p>
        <CodeBlock title="dataset.tsx" code={keyCode} />
      </DocsSection>

      <Options
        head="On the form"
        rows={[
          [<code key="n">form.undo(), form.redo()</code>, "Do what the keys do.", "—"],
          [<code key="n">form.canUndo, form.canRedo</code>, "Say if a button can act.", "—"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Why is there no handle?",
            answer:
              "It needs a mouse, pen or finger. It shows only when one range is selected, the range has an editable column and no editor is open.",
          },
          {
            question: "How do I fill by keyboard?",
            answer: "Copy a value, select a range and paste. One value fills the whole selection.",
          },
          {
            question: "What is not undone?",
            answer:
              "Sorting, filtering, selection and column changes. The last 100 steps are kept, and a new edit clears redo.",
          },
          {
            question: "Does undo reach filtered-out rows?",
            answer:
              "Yes. The first visible changed cell becomes active. An open editor keeps the undo keys for its input.",
          },
          {
            question: "When is a step dropped?",
            answer: (
              <>
                When your app changed a cell, or removed its row or column. The grid shows an error
                and older steps stay. An edit your app did not write back to <code>data</code> is
                skipped. Replacing <code>data</code> with equal values keeps the history. Objects such
                as <code>Date</code> match only while they are the same object.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
